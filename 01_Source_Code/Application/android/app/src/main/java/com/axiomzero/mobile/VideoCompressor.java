package com.axiomzero.mobile;

import android.content.Context;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import androidx.annotation.NonNull;
import androidx.annotation.OptIn;
import androidx.media3.common.Format;
import androidx.media3.common.MediaItem;
import androidx.media3.common.Metadata;
import androidx.media3.common.MimeTypes;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.container.Mp4LocationData;
import androidx.media3.effect.Presentation;
import androidx.media3.muxer.BufferInfo;
import androidx.media3.muxer.Muxer;
import androidx.media3.muxer.MuxerException;
import androidx.media3.transformer.Composition;
import androidx.media3.transformer.DefaultEncoderFactory;
import androidx.media3.transformer.DefaultMuxer;
import androidx.media3.transformer.EditedMediaItem;
import androidx.media3.transformer.EditedMediaItemSequence;
import androidx.media3.transformer.Effects;
import androidx.media3.transformer.ExportException;
import androidx.media3.transformer.ExportResult;
import androidx.media3.transformer.Transformer;
import androidx.media3.transformer.VideoEncoderSettings;
import com.google.common.collect.ImmutableList;
import java.io.File;
import java.nio.ByteBuffer;
import java.util.Collections;

/** Re-encodes a recorded video to 720p H.264/AAC MP4 without its GPS location. */
@OptIn(markerClass = UnstableApi.class)
final class VideoCompressor {

    interface Callback {
        void onFinished(boolean ok);
    }

    private static final int SHORT_SIDE_PX = 720;
    /** 30 seconds comes to about 8 MB including audio, inside the 10 MB request limit. */
    private static final int VIDEO_BITRATE = 2_000_000;

    private VideoCompressor() {}

    static void compress(Context context, File source, File target, int maxSeconds, Callback callback) {
        new Handler(Looper.getMainLooper()).post(() -> {
            try {
                MediaItem item = new MediaItem.Builder()
                    .setUri(Uri.fromFile(source))
                    .setClippingConfiguration(
                        new MediaItem.ClippingConfiguration.Builder().setEndPositionMs(maxSeconds * 1000L).build()
                    )
                    .build();
                EditedMediaItem edited = new EditedMediaItem.Builder(item)
                    .setEffects(
                        new Effects(
                            Collections.emptyList(),
                            Collections.singletonList(Presentation.createForShortSide(SHORT_SIDE_PX))
                        )
                    )
                    .build();
                // Many phones record HDR by default, which H.264 players and officers' browsers cannot show.
                Composition composition = new Composition.Builder(
                    EditedMediaItemSequence.withAudioAndVideoFrom(Collections.singletonList(edited))
                )
                    .setHdrMode(Composition.HDR_MODE_TONE_MAP_HDR_TO_SDR_USING_OPEN_GL)
                    .build();
                new Transformer.Builder(context)
                    .setVideoMimeType(MimeTypes.VIDEO_H264)
                    .setAudioMimeType(MimeTypes.AUDIO_AAC)
                    .setEncoderFactory(
                        new DefaultEncoderFactory.Builder(context)
                            .setRequestedVideoEncoderSettings(
                                new VideoEncoderSettings.Builder().setBitrate(VIDEO_BITRATE).build()
                            )
                            .build()
                    )
                    .setMuxerFactory(new NoLocationMuxerFactory())
                    .addListener(
                        new Transformer.Listener() {
                            @Override
                            public void onCompleted(@NonNull Composition c, @NonNull ExportResult r) {
                                callback.onFinished(true);
                            }

                            @Override
                            public void onError(
                                @NonNull Composition c,
                                @NonNull ExportResult r,
                                @NonNull ExportException e
                            ) {
                                callback.onFinished(false);
                            }
                        }
                    )
                    .build()
                    .start(composition, target.getAbsolutePath());
            } catch (RuntimeException e) {
                callback.onFinished(false);
            }
        });
    }

    /** Media3 copies the source video's GPS position by default; citizens must not share it unknowingly. */
    private static final class NoLocationMuxerFactory implements Muxer.Factory {

        private final Muxer.Factory delegate = new DefaultMuxer.Factory();

        @NonNull
        @Override
        public Muxer create(@NonNull String path) throws MuxerException {
            Muxer muxer = delegate.create(path);
            return new Muxer() {
                @Override
                public int addTrack(@NonNull Format format) throws MuxerException {
                    return muxer.addTrack(format);
                }

                @Override
                public void writeSampleData(int trackId, @NonNull ByteBuffer data, @NonNull BufferInfo info)
                    throws MuxerException {
                    muxer.writeSampleData(trackId, data, info);
                }

                @Override
                public void addMetadataEntry(@NonNull Metadata.Entry entry) {
                    if (!(entry instanceof Mp4LocationData)) muxer.addMetadataEntry(entry);
                }

                @Override
                public void close() throws MuxerException {
                    muxer.close();
                }
            };
        }

        @NonNull
        @Override
        public ImmutableList<String> getSupportedSampleMimeTypes(int trackType) {
            return delegate.getSupportedSampleMimeTypes(trackType);
        }

        @Override
        public boolean supportsWritingNegativeTimestampsInEditList() {
            return delegate.supportsWritingNegativeTimestampsInEditList();
        }
    }
}
