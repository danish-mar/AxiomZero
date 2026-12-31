package com.axiomzero.mobile;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.MediaRecorder;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.util.Base64;
import androidx.core.app.ActivityCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.UUID;

/**
 * Minimal local Capacitor plugin for citizen voice complaint capture & playback.
 *
 * Security & privacy guarantees:
 * - Zero broad storage permissions; stores temporary audio strictly in app-private cache dir.
 * - Never records automatically or in the background (stops & releases mic on pause / focus loss).
 * - Never logs audio bytes, base64, transcripts, or personal details.
 * - Outputs MPEG-4 / AAC (`audio/mp4`, `.m4a`), natively supported by backend ALLOWED_AUDIO_MIMES.
 */
@CapacitorPlugin(
    name = "AxiomAudio",
    permissions = {
        @Permission(
            alias = "microphone",
            strings = { Manifest.permission.RECORD_AUDIO }
        )
    }
)
public class AxiomAudioPlugin extends Plugin {

    private static final String VOICE_DIR_NAME = "axiom_voice";
    private static final String PREF_NAME = "axiom_audio_meta";
    private static final String KEY_MIC_REQUESTED = "mic_permission_requested";
    private static final int MAX_DURATION_MS = 120_000;
    private static final int SAMPLE_RATE = 16_000;
    private static final int BIT_RATE = 48_000;

    private MediaRecorder recorder;
    private MediaPlayer player;
    private AudioManager audioManager;
    private AudioFocusRequest recordFocusRequest;
    private AudioFocusRequest playFocusRequest;

    private File activeRecordFile;
    private String activeRecordId;
    private long recordStartMs;
    private boolean isRecording;

    private String activePlayId;
    private boolean isPaused;

    private final AudioManager.OnAudioFocusChangeListener focusChangeListener = focusChange -> {
        if (
            focusChange == AudioManager.AUDIOFOCUS_LOSS
                || focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT
        ) {
            if (isRecording) {
                JSObject payload = finalizeRecordingLocked(true);
                payload.put("reason", "audio_focus_lost");
                notifyListeners("recordingInterrupted", payload);
            }
            if (player != null && player.isPlaying()) {
                player.pause();
                isPaused = true;
                JSObject payload = new JSObject();
                payload.put("reason", "audio_focus_lost");
                notifyListeners("playbackInterrupted", payload);
            }
        }
    };

    private File getVoiceDir() {
        File dir = new File(getContext().getCacheDir(), VOICE_DIR_NAME);
        if (!dir.exists()) {
            //noinspection ResultOfMethodCallIgnored
            dir.mkdirs();
        }
        return dir;
    }

    private SharedPreferences getPrefs() {
        return getContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    private AudioManager getAudioManager() {
        if (audioManager == null) {
            audioManager = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        }
        return audioManager;
    }

    private JSObject buildPermissionResult() {
        PermissionState state = getPermissionState("microphone");
        boolean requestedBefore = getPrefs().getBoolean(KEY_MIC_REQUESTED, false);
        boolean showRationale =
            getActivity() != null
                && ActivityCompat.shouldShowRequestPermissionRationale(
                    getActivity(),
                    Manifest.permission.RECORD_AUDIO
                );
        String normalized;
        boolean permanentlyDenied = false;
        if (state == PermissionState.GRANTED) {
            normalized = "granted";
        } else if (showRationale) {
            normalized = "prompt-with-rationale";
        } else if (requestedBefore) {
            normalized = "denied";
            permanentlyDenied = true;
        } else {
            normalized = "prompt";
        }
        JSObject out = new JSObject();
        out.put("state", normalized);
        out.put("permanentlyDenied", permanentlyDenied);
        return out;
    }

    @PluginMethod
    public void checkMicrophonePermission(PluginCall call) {
        call.resolve(buildPermissionResult());
    }

    @PluginMethod
    public void requestMicrophonePermission(PluginCall call) {
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            call.resolve(buildPermissionResult());
            return;
        }
        getPrefs().edit().putBoolean(KEY_MIC_REQUESTED, true).apply();
        requestPermissionForAlias("microphone", call, "microphonePermissionCallback");
    }

    @PermissionCallback
    private void microphonePermissionCallback(PluginCall call) {
        call.resolve(buildPermissionResult());
    }

    @PluginMethod
    public void openAppSettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
            intent.setData(Uri.fromParts("package", getContext().getPackageName(), null));
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open application settings.");
        }
    }

    private void requestFocusForRecording() {
        AudioManager am = getAudioManager();
        if (am == null) return;
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build();
        recordFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(attrs)
            .setOnAudioFocusChangeListener(focusChangeListener)
            .build();
        am.requestAudioFocus(recordFocusRequest);
    }

    private void abandonRecordingFocus() {
        AudioManager am = getAudioManager();
        if (am != null && recordFocusRequest != null) {
            am.abandonAudioFocusRequest(recordFocusRequest);
            recordFocusRequest = null;
        }
    }

    private void requestFocusForPlayback() {
        AudioManager am = getAudioManager();
        if (am == null) return;
        AudioAttributes attrs = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build();
        playFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
            .setAudioAttributes(attrs)
            .setOnAudioFocusChangeListener(focusChangeListener)
            .build();
        am.requestAudioFocus(playFocusRequest);
    }

    private void abandonPlaybackFocus() {
        AudioManager am = getAudioManager();
        if (am != null && playFocusRequest != null) {
            am.abandonAudioFocusRequest(playFocusRequest);
            playFocusRequest = null;
        }
    }

    @PluginMethod
    public synchronized void startRecording(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            call.reject("Microphone permission is required.", "PERMISSION_DENIED");
            return;
        }
        stopPlaybackInternal();
        if (isRecording) {
            call.reject("Recording is already in progress.", "ALREADY_RECORDING");
            return;
        }

        try {
            String fileId = "voice-" + UUID.randomUUID().toString();
            File output = new File(getVoiceDir(), fileId + ".m4a");
            MediaRecorder mr = Build.VERSION.SDK_INT >= Build.VERSION_CODES.S
                ? new MediaRecorder(getContext())
                : new MediaRecorder();

            mr.setAudioSource(MediaRecorder.AudioSource.MIC);
            mr.setOutputFormat(MediaRecorder.OutputFormat.MPEG_4);
            mr.setAudioEncoder(MediaRecorder.AudioEncoder.AAC);
            mr.setAudioSamplingRate(SAMPLE_RATE);
            mr.setAudioEncodingBitRate(BIT_RATE);
            mr.setAudioChannels(1);
            mr.setMaxDuration(MAX_DURATION_MS);
            mr.setOutputFile(output.getAbsolutePath());
            mr.setOnInfoListener((r, what, extra) -> {
                if (what == MediaRecorder.MEDIA_RECORDER_INFO_MAX_DURATION_REACHED) {
                    JSObject done = finalizeRecordingLocked(true);
                    done.put("reason", "max_duration");
                    notifyListeners("recordingInterrupted", done);
                }
            });

            requestFocusForRecording();
            mr.prepare();
            mr.start();

            recorder = mr;
            activeRecordFile = output;
            activeRecordId = fileId;
            recordStartMs = System.currentTimeMillis();
            isRecording = true;

            JSObject out = new JSObject();
            out.put("fileId", fileId);
            out.put("mimeType", "audio/mp4");
            out.put("maxDurationSeconds", MAX_DURATION_MS / 1000);
            call.resolve(out);
        } catch (Exception e) {
            releaseRecorderSafely();
            abandonRecordingFocus();
            if (activeRecordFile != null && activeRecordFile.exists()) {
                //noinspection ResultOfMethodCallIgnored
                activeRecordFile.delete();
            }
            activeRecordFile = null;
            activeRecordId = null;
            isRecording = false;
            call.reject("Microphone is unavailable right now.", "MIC_UNAVAILABLE");
        }
    }

    private void releaseRecorderSafely() {
        if (recorder != null) {
            try {
                recorder.reset();
            } catch (Exception ignored) {
            }
            try {
                recorder.release();
            } catch (Exception ignored) {
            }
            recorder = null;
        }
    }

    private synchronized JSObject finalizeRecordingLocked(boolean interrupted) {
        JSObject out = new JSObject();
        out.put("interrupted", interrupted);
        long elapsedMs = Math.max(0L, System.currentTimeMillis() - recordStartMs);
        File file = activeRecordFile;
        String fileId = activeRecordId;

        if (recorder != null) {
            try {
                recorder.stop();
            } catch (RuntimeException ignored) {
                // Stop called immediately after start; file may be empty.
            }
            releaseRecorderSafely();
        }
        abandonRecordingFocus();
        isRecording = false;
        activeRecordFile = null;
        activeRecordId = null;

        if (file == null || !file.exists() || file.length() == 0L) {
            if (file != null && file.exists()) {
                //noinspection ResultOfMethodCallIgnored
                file.delete();
            }
            out.put("empty", true);
            out.put("sizeBytes", 0);
            out.put("durationMs", elapsedMs);
            return out;
        }

        // Read accurate duration via MediaPlayer metadata when possible
        long actualDurationMs = elapsedMs;
        MediaPlayer probe = new MediaPlayer();
        try {
            probe.setDataSource(file.getAbsolutePath());
            probe.prepare();
            int d = probe.getDuration();
            if (d > 0) actualDurationMs = d;
        } catch (Exception ignored) {
        } finally {
            probe.release();
        }

        out.put("empty", false);
        out.put("fileId", fileId);
        out.put("fileName", fileId + ".m4a");
        out.put("mimeType", "audio/mp4");
        out.put("sizeBytes", file.length());
        out.put("durationMs", actualDurationMs);
        return out;
    }

    @PluginMethod
    public void stopRecording(PluginCall call) {
        if (!isRecording) {
            call.reject("No active recording.", "NOT_RECORDING");
            return;
        }
        JSObject result = finalizeRecordingLocked(false);
        if (result.optBoolean("empty", true)) {
            call.reject("Recording was empty. Please speak clearly and try again.", "EMPTY_RECORDING");
            return;
        }
        call.resolve(result);
    }

    @PluginMethod
    public void readRecordingBase64(PluginCall call) {
        String fileId = call.getString("fileId", "");
        File file = resolveSafeVoiceFile(fileId);
        if (file == null || !file.exists()) {
            call.reject("Recording file was not found.", "NOT_FOUND");
            return;
        }
        try (FileInputStream fis = new FileInputStream(file)) {
            byte[] data = new byte[(int) file.length()];
            int readTotal = 0;
            while (readTotal < data.length) {
                int r = fis.read(data, readTotal, data.length - readTotal);
                if (r < 0) break;
                readTotal += r;
            }
            String b64 = Base64.encodeToString(data, 0, readTotal, Base64.NO_WRAP);
            JSObject out = new JSObject();
            out.put("base64", b64);
            out.put("mimeType", "audio/mp4");
            out.put("fileName", file.getName());
            out.put("sizeBytes", readTotal);
            call.resolve(out);
        } catch (IOException e) {
            call.reject("Could not read recording file.", "READ_ERROR");
        }
    }

    @PluginMethod
    public void startPlayback(PluginCall call) {
        String fileId = call.getString("fileId", "");
        File file = resolveSafeVoiceFile(fileId);
        if (file == null || !file.exists()) {
            call.reject("Recording file was not found.", "NOT_FOUND");
            return;
        }
        if (isRecording) {
            call.reject("Cannot play while recording.", "ALREADY_RECORDING");
            return;
        }
        try {
            if (player != null && fileId.equals(activePlayId) && isPaused) {
                requestFocusForPlayback();
                player.start();
                isPaused = false;
                JSObject out = new JSObject();
                out.put("state", "playing");
                out.put("positionMs", player.getCurrentPosition());
                out.put("durationMs", player.getDuration());
                call.resolve(out);
                return;
            }

            stopPlaybackInternal();
            MediaPlayer mp = new MediaPlayer();
            mp.setDataSource(file.getAbsolutePath());
            mp.setOnCompletionListener(m -> {
                stopPlaybackInternal();
                JSObject payload = new JSObject();
                payload.put("fileId", fileId);
                notifyListeners("playbackEnded", payload);
            });
            mp.setOnErrorListener((m, what, extra) -> {
                stopPlaybackInternal();
                JSObject payload = new JSObject();
                payload.put("fileId", fileId);
                notifyListeners("playbackEnded", payload);
                return true;
            });
            mp.prepare();
            requestFocusForPlayback();
            mp.start();
            player = mp;
            activePlayId = fileId;
            isPaused = false;

            JSObject out = new JSObject();
            out.put("state", "playing");
            out.put("positionMs", mp.getCurrentPosition());
            out.put("durationMs", mp.getDuration());
            call.resolve(out);
        } catch (Exception e) {
            stopPlaybackInternal();
            call.reject("Could not play this recording.", "PLAYBACK_ERROR");
        }
    }

    @PluginMethod
    public void pausePlayback(PluginCall call) {
        if (player != null && player.isPlaying()) {
            player.pause();
            isPaused = true;
            JSObject out = new JSObject();
            out.put("state", "paused");
            out.put("positionMs", player.getCurrentPosition());
            out.put("durationMs", player.getDuration());
            call.resolve(out);
            return;
        }
        JSObject out = new JSObject();
        out.put("state", "idle");
        out.put("positionMs", 0);
        out.put("durationMs", 0);
        call.resolve(out);
    }

    @PluginMethod
    public void stopPlayback(PluginCall call) {
        stopPlaybackInternal();
        call.resolve();
    }

    private void stopPlaybackInternal() {
        if (player != null) {
            try {
                if (player.isPlaying()) player.stop();
            } catch (Exception ignored) {
            }
            try {
                player.release();
            } catch (Exception ignored) {
            }
            player = null;
        }
        activePlayId = null;
        isPaused = false;
        abandonPlaybackFocus();
    }

    @PluginMethod
    public void deleteRecording(PluginCall call) {
        String fileId = call.getString("fileId", "");
        if (fileId.equals(activePlayId)) {
            stopPlaybackInternal();
        }
        File file = resolveSafeVoiceFile(fileId);
        if (file != null && file.exists()) {
            //noinspection ResultOfMethodCallIgnored
            file.delete();
        }
        call.resolve();
    }

    @PluginMethod
    public void cleanupRecordings(PluginCall call) {
        stopPlaybackInternal();
        File dir = getVoiceDir();
        File[] files = dir.listFiles();
        int deleted = 0;
        if (files != null) {
            for (File f : files) {
                if (activeRecordFile != null && f.equals(activeRecordFile)) continue;
                if (f.isFile() && f.delete()) {
                    deleted += 1;
                }
            }
        }
        JSObject out = new JSObject();
        out.put("deleted", deleted);
        call.resolve(out);
    }

    private File resolveSafeVoiceFile(String fileId) {
        if (fileId == null || fileId.isEmpty()) return null;
        // Strict allowlist against path traversal
        if (!fileId.matches("^voice-[a-fA-F0-9\\-]{1,64}$")) return null;
        return new File(getVoiceDir(), fileId + ".m4a");
    }

    @Override
    protected void handleOnPause() {
        super.handleOnPause();
        if (isRecording) {
            JSObject done = finalizeRecordingLocked(true);
            done.put("reason", "backgrounded");
            notifyListeners("recordingInterrupted", done);
        }
        if (player != null && player.isPlaying()) {
            player.pause();
            isPaused = true;
            JSObject payload = new JSObject();
            payload.put("reason", "backgrounded");
            notifyListeners("playbackInterrupted", payload);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (isRecording) {
            finalizeRecordingLocked(true);
        }
        stopPlaybackInternal();
        super.handleOnDestroy();
    }
}
