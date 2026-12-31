package za.rapidrise.dogdoku.uitest;

import android.app.Activity;
import android.app.Instrumentation;
import android.app.UiAutomation;
import android.graphics.Rect;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Base64;
import android.view.InputDevice;
import android.view.MotionEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import org.json.JSONArray;
import java.nio.charset.StandardCharsets;

/** Read the current accessibility tree of the foreground app on a disposable emulator. */
public final class WindowTest extends Instrumentation {
    private Bundle arguments;

    @Override public void onCreate(Bundle options) {
        super.onCreate(options);
        arguments = options;
        start();
    }

    private void addNode(AccessibilityNodeInfo node, JSONArray rows) {
        if (node == null) return;
        Rect box = new Rect();
        node.getBoundsInScreen(box);
        String name = (node.getText() == null ? "" : node.getText().toString()) + " " +
                (node.getContentDescription() == null ? "" : node.getContentDescription().toString());
        if (node.isVisibleToUser() && !name.trim().isEmpty() && !box.isEmpty()) {
            rows.put(new JSONArray().put(name.trim()).put(box.centerX()).put(box.centerY()));
        }
        for (int i = 0; i < node.getChildCount(); i++) addNode(node.getChild(i), rows);
        node.recycle();
    }

    private void touch(UiAutomation ui, int x, int y) {
        long down = SystemClock.uptimeMillis();
        MotionEvent start = MotionEvent.obtain(down, down, MotionEvent.ACTION_DOWN, x, y, 0);
        start.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        ui.injectInputEvent(start, true);
        start.recycle();
        SystemClock.sleep(25);
        MotionEvent end = MotionEvent.obtain(down, SystemClock.uptimeMillis(), MotionEvent.ACTION_UP, x, y, 0);
        end.setSource(InputDevice.SOURCE_TOUCHSCREEN);
        ui.injectInputEvent(end, true);
        end.recycle();
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            UiAutomation automation = getUiAutomation();
            if ("double".equals(arguments.getString("action"))) {
                int x = Integer.parseInt(arguments.getString("x"));
                int y = Integer.parseInt(arguments.getString("y"));
                touch(automation, x, y);
                SystemClock.sleep(65);
                touch(automation, x, y);
            } else {
                // The on-screen clock changes every second. A live tree does not
                // depend on Android's one-second accessibility-idle heuristic.
                AccessibilityNodeInfo root = automation.getRootInActiveWindow();
                for (int i = 0; i < 10 && root == null; i++) {
                    SystemClock.sleep(100);
                    root = automation.getRootInActiveWindow();
                }
                JSONArray nodes = new JSONArray();
                addNode(root, nodes);
                result.putString("tree", Base64.encodeToString(
                        nodes.toString().getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP));
            }
            finish(Activity.RESULT_OK, result);
        } catch (Exception e) {
            result.putString("error", e.toString());
            finish(Activity.RESULT_CANCELED, result);
        }
    }
}
