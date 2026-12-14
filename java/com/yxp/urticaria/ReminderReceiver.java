package com.yxp.urticaria;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class ReminderReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        String label = intent.getStringExtra("label");
        String type = intent.getStringExtra("type");
        String kind = intent.getStringExtra("kind");
        String hhmm = intent.getStringExtra("time");
        int code = intent.getIntExtra("code", 1000);

        if ("selftest".equals(type)) {
            ReminderScheduler.notifySelfTest(context, code);
            return;
        }

        if ("bio".equals(type)) {
            ReminderScheduler.notifyNow(context, label == null ? "用药提醒" : label,
                    type, kind == null ? "main" : kind, code);
            return;
        }

        if (hhmm != null && hhmm.length() > 0) {
            ReminderScheduler.notifyDaily(context, hhmm, code);
            ReminderScheduler.rescheduleDailyAfterFire(context, hhmm);
        }
    }
}
