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
        String rid = intent.getStringExtra("rid");
        String hhmm = intent.getStringExtra("time");
        int code = intent.getIntExtra("code", 1000);

        ReminderScheduler.notifyNow(context, label == null ? "用药提醒" : label,
                type == null ? "med" : type, kind == null ? "main" : kind, code);

        if (!"bio".equals(type) && rid != null && hhmm != null && hhmm.length() > 0) {
            ReminderScheduler.rescheduleAfterFire(context, rid, hhmm);
        }
    }
}
