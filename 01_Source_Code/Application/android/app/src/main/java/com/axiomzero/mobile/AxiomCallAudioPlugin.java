package com.axiomzero.mobile;

import android.app.Activity;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.AudioDeviceCallback;
import android.media.AudioDeviceInfo;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Phone-call audio for a Vaani call: earpiece, speaker, wired or Bluetooth output, the call volume keys,
 * and the screen turning off at the ear. It never records or sees audio; the WebView streams that.
 *
 * All state is touched on the main thread only.
 */
@CapacitorPlugin(name = "AxiomCallAudio")
public class AxiomCallAudioPlugin extends Plugin {

    private static final String EARPIECE = "earpiece";
    private static final String SPEAKER = "speaker";
    private static final String WIRED = "wired";
    private static final String BLUETOOTH = "bluetooth";
    /** Where a call goes when the citizen has not chosen, like a normal phone call. */
    private static final String[] DEFAULT_ORDER = { BLUETOOTH, WIRED, EARPIECE, SPEAKER };
    /** The WebView picks its own output when the microphone opens, so ours is applied again after it. */
    private static final long[] REAPPLY_DELAYS_MS = { 400, 1500 };

    private final Handler main = new Handler(Looper.getMainLooper());
    private AudioManager audio;
    private AudioFocusRequest focusRequest;
    private PowerManager.WakeLock proximityLock;
    private AudioDeviceCallback deviceCallback;
    private Map<String, AudioDeviceInfo> routes = new LinkedHashMap<>();
    private String current;
    private boolean active;

    @PluginMethod
    public void start(PluginCall call) {
        main.post(() -> {
            begin();
            call.resolve(describe());
        });
    }

    @PluginMethod
    public void setRoute(PluginCall call) {
        String route = call.getString("route");
        main.post(() -> {
            if (!active || route == null || !routes.containsKey(route)) {
                call.reject("Audio route is not available", "ROUTE_UNAVAILABLE");
                return;
            }
            current = route;
            applyRoute();
            call.resolve(describe());
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> {
            finish();
            call.resolve();
        });
    }

    @Override
    protected void handleOnDestroy() {
        finish();
    }

    private void begin() {
        if (active) return;
        active = true;
        audio = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        AudioAttributes attributes = new AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build();
        // Pauses music from other apps for the length of the call.
        focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(attributes)
            .setOnAudioFocusChangeListener(change -> {})
            .build();
        audio.requestAudioFocus(focusRequest);
        setVolumeStream(AudioManager.STREAM_VOICE_CALL);

        routes = findRoutes();
        current = defaultRoute();
        applyRoute();
        for (long delay : REAPPLY_DELAYS_MS) main.postDelayed(this::applyRoute, delay);

        deviceCallback = new AudioDeviceCallback() {
            @Override
            public void onAudioDevicesAdded(AudioDeviceInfo[] added) {
                onDevicesChanged();
            }

            @Override
            public void onAudioDevicesRemoved(AudioDeviceInfo[] removed) {
                onDevicesChanged();
            }
        };
        audio.registerAudioDeviceCallback(deviceCallback, main);
    }

    private void finish() {
        if (!active) return;
        active = false;
        main.removeCallbacksAndMessages(null);
        audio.unregisterAudioDeviceCallback(deviceCallback);
        updateProximity(false);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            audio.clearCommunicationDevice();
        } else {
            setLegacyRoute(null);
        }
        audio.setMode(AudioManager.MODE_NORMAL);
        audio.abandonAudioFocusRequest(focusRequest);
        setVolumeStream(AudioManager.USE_DEFAULT_STREAM_TYPE);
        routes = new LinkedHashMap<>();
        current = null;
    }

    /** Headphones that were just connected take over the call; if the current device left, use the default. */
    private void onDevicesChanged() {
        if (!active) return;
        Map<String, AudioDeviceInfo> before = routes;
        routes = findRoutes();
        for (String route : new String[] { WIRED, BLUETOOTH }) {
            if (routes.containsKey(route) && !before.containsKey(route)) current = route;
        }
        if (current == null || !routes.containsKey(current)) current = defaultRoute();
        applyRoute();
        notifyListeners("routesChanged", describe());
    }

    private Map<String, AudioDeviceInfo> findRoutes() {
        Map<String, AudioDeviceInfo> found = new LinkedHashMap<>();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            for (AudioDeviceInfo device : audio.getAvailableCommunicationDevices()) addRoute(found, device);
        } else {
            for (AudioDeviceInfo device : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) addRoute(found, device);
        }
        return found;
    }

    private static void addRoute(Map<String, AudioDeviceInfo> found, AudioDeviceInfo device) {
        String route = routeOf(device.getType());
        if (route != null && !found.containsKey(route)) found.put(route, device);
    }

    private static String routeOf(int type) {
        switch (type) {
            case AudioDeviceInfo.TYPE_BUILTIN_EARPIECE:
                return EARPIECE;
            case AudioDeviceInfo.TYPE_BUILTIN_SPEAKER:
                return SPEAKER;
            case AudioDeviceInfo.TYPE_WIRED_HEADSET:
            case AudioDeviceInfo.TYPE_WIRED_HEADPHONES:
            case AudioDeviceInfo.TYPE_USB_HEADSET:
                return WIRED;
            case AudioDeviceInfo.TYPE_BLUETOOTH_SCO:
            case AudioDeviceInfo.TYPE_BLE_HEADSET:
            case AudioDeviceInfo.TYPE_HEARING_AID:
                return BLUETOOTH;
            default:
                return null;
        }
    }

    private String defaultRoute() {
        for (String route : DEFAULT_ORDER) {
            if (routes.containsKey(route)) return route;
        }
        return null;
    }

    private void applyRoute() {
        if (!active || current == null) return;
        audio.setMode(AudioManager.MODE_IN_COMMUNICATION);
        AudioDeviceInfo device = routes.get(current);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            if (device != null) audio.setCommunicationDevice(device);
        } else {
            setLegacyRoute(current);
        }
        updateProximity(EARPIECE.equals(current));
    }

    @SuppressWarnings("deprecation")
    private void setLegacyRoute(String route) {
        if (BLUETOOTH.equals(route)) {
            audio.setSpeakerphoneOn(false);
            audio.startBluetoothSco();
            audio.setBluetoothScoOn(true);
        } else {
            if (audio.isBluetoothScoOn()) {
                audio.setBluetoothScoOn(false);
                audio.stopBluetoothSco();
            }
            audio.setSpeakerphoneOn(SPEAKER.equals(route));
        }
    }

    /** Turns the screen off while the phone is at the ear, so the cheek cannot press buttons. */
    private void updateProximity(boolean atEar) {
        if (atEar && proximityLock == null) {
            PowerManager power = (PowerManager) getContext().getSystemService(Context.POWER_SERVICE);
            if (!power.isWakeLockLevelSupported(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK)) return;
            proximityLock = power.newWakeLock(PowerManager.PROXIMITY_SCREEN_OFF_WAKE_LOCK, "axiomzero:call");
            proximityLock.setReferenceCounted(false);
            proximityLock.acquire(60 * 60 * 1000L);
        } else if (!atEar && proximityLock != null) {
            if (proximityLock.isHeld()) proximityLock.release(PowerManager.RELEASE_FLAG_WAIT_FOR_NO_PROXIMITY);
            proximityLock = null;
        }
    }

    private void setVolumeStream(int stream) {
        Activity activity = getActivity();
        if (activity != null) activity.setVolumeControlStream(stream);
    }

    private JSObject describe() {
        JSArray list = new JSArray();
        for (Map.Entry<String, AudioDeviceInfo> entry : routes.entrySet()) {
            JSObject item = new JSObject();
            item.put("route", entry.getKey());
            // Built-in outputs report the phone model, which would only confuse.
            if (BLUETOOTH.equals(entry.getKey())) item.put("name", entry.getValue().getProductName().toString());
            list.put(item);
        }
        JSObject result = new JSObject();
        result.put("routes", list);
        if (current != null) result.put("current", current);
        return result;
    }
}
