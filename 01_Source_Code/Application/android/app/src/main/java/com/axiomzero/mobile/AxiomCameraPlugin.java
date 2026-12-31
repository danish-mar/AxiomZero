package com.axiomzero.mobile;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.util.UUID;

/**
 * Minimal local Capacitor plugin that captures a photo or short video with the phone's camera app.
 *
 * Security & privacy guarantees:
 * - Uses the system camera app, so this app never holds the CAMERA permission.
 * - Captures go to the app-private cache and are deleted as soon as they are handed to the WebView.
 * - Never logs media bytes, paths, or personal details.
 */
@CapacitorPlugin(name = "AxiomCamera")
public class AxiomCameraPlugin extends Plugin {

    private static final String MEDIA_DIR_NAME = "axiom_media";
    /** Photos are downscaled in the WebView afterwards, so originals may exceed the upload limit. */
    private static final long MAX_PHOTO_SOURCE_BYTES = 40L * 1024 * 1024;
    /** Camera apps record at far higher quality than the upload limit allows; videos are compressed here. */
    private static final long MAX_VIDEO_SOURCE_BYTES = 500L * 1024 * 1024;

    /** Read with getInt: PluginCall.getLong ignores JS numbers that fit in an int and returns its default. */
    private static final int DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024 - 64 * 1024;

    private File activeFile;

    @Override
    public void load() {
        deleteAllCaptures();
    }

    private File getMediaDir() {
        File dir = new File(getContext().getCacheDir(), MEDIA_DIR_NAME);
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return dir;
    }

    private void deleteAllCaptures() {
        File[] files = getMediaDir().listFiles();
        if (files == null) return;
        for (File f : files) deleteQuietly(f);
    }

    private static void deleteQuietly(File file) {
        if (file != null && file.exists()) {
            //noinspection ResultOfMethodCallIgnored
            file.delete();
        }
    }

    @PluginMethod
    public void capture(PluginCall call) {
        if (activeFile != null) {
            call.reject("The camera is already open.", "CAMERA_BUSY");
            return;
        }
        boolean video = "video".equals(call.getString("kind"));
        File target = new File(getMediaDir(), "capture-" + UUID.randomUUID() + (video ? ".mp4" : ".jpg"));
        try {
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", target);
            Intent intent = new Intent(video ? MediaStore.ACTION_VIDEO_CAPTURE : MediaStore.ACTION_IMAGE_CAPTURE);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, uri);
            intent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (video) {
                // Camera apps may ignore this hint, so compression also trims to the same length.
                intent.putExtra(MediaStore.EXTRA_DURATION_LIMIT, call.getInt("maxSeconds", 30));
            }
            activeFile = target;
            startActivityForResult(call, intent, "captureResult");
        } catch (ActivityNotFoundException | SecurityException | IllegalArgumentException e) {
            activeFile = null;
            call.reject("No camera app is available.", "CAMERA_UNAVAILABLE");
        }
    }

    @ActivityCallback
    private void captureResult(PluginCall call, ActivityResult result) {
        File file = activeFile;
        activeFile = null;
        if (call == null) {
            deleteQuietly(file);
            return;
        }
        if (result.getResultCode() != Activity.RESULT_OK || file == null) {
            deleteQuietly(file);
            JSObject out = new JSObject();
            out.put("cancelled", true);
            call.resolve(out);
            return;
        }
        Uri returned = result.getData() != null ? result.getData().getData() : null;
        getBridge().execute(() -> deliver(call, file, returned));
    }

    private void deliver(PluginCall call, File file, Uri returned) {
        boolean video = "video".equals(call.getString("kind"));
        long limit = video ? MAX_VIDEO_SOURCE_BYTES : MAX_PHOTO_SOURCE_BYTES;
        boolean handedOff = false;
        try {
            // Some camera apps ignore EXTRA_OUTPUT and only return the location of their own copy.
            if (file.length() == 0L && returned != null) copyBounded(returned, file, limit);
            if (file.length() == 0L) {
                call.reject("The camera returned nothing.", "CAMERA_UNAVAILABLE");
                return;
            }
            if (file.length() > limit) {
                call.reject("The capture is too large.", "TOO_LARGE");
                return;
            }
            if (video) {
                handedOff = true;
                compress(call, file);
            } else {
                resolveWithFile(call, file, "image/jpeg");
            }
        } catch (IOException | SecurityException | OutOfMemoryError e) {
            call.reject("Could not read the capture.", "CAMERA_UNAVAILABLE");
        } finally {
            if (!handedOff) deleteQuietly(file);
        }
    }

    private void resolveWithFile(PluginCall call, File file, String mimeType) throws IOException {
        JSObject out = new JSObject();
        out.put("cancelled", false);
        out.put("base64", Base64.encodeToString(Files.readAllBytes(file.toPath()), Base64.NO_WRAP));
        out.put("mimeType", mimeType);
        call.resolve(out);
    }

    private void compress(PluginCall call, File source) {
        File target = new File(getMediaDir(), "video-" + UUID.randomUUID() + ".mp4");
        VideoCompressor.compress(
            getContext(),
            source,
            target,
            call.getInt("maxSeconds", 30),
            (ok) -> getBridge().execute(() -> {
                deleteQuietly(source);
                try {
                    if (!ok || target.length() == 0L) {
                        call.reject("Could not process the video.", "PROCESSING_FAILED");
                    } else if (target.length() > call.getInt("maxBytes", DEFAULT_MAX_UPLOAD_BYTES)) {
                        call.reject("The capture is too large.", "TOO_LARGE");
                    } else {
                        resolveWithFile(call, target, "video/mp4");
                    }
                } catch (IOException | OutOfMemoryError e) {
                    call.reject("Could not read the capture.", "PROCESSING_FAILED");
                } finally {
                    deleteQuietly(target);
                }
            })
        );
    }

    /** Copies one byte past the limit at most, so the caller's size check still rejects it. */
    private void copyBounded(Uri source, File target, long limit) throws IOException {
        try (
            InputStream in = getContext().getContentResolver().openInputStream(source);
            OutputStream out = new FileOutputStream(target)
        ) {
            if (in == null) return;
            byte[] buf = new byte[64 * 1024];
            long total = 0;
            int n;
            while (total <= limit && (n = in.read(buf)) > 0) {
                out.write(buf, 0, n);
                total += n;
            }
        }
    }
}
