export type ReminderScheduleInput = {
  userId: string;
  claimId: string;
  title: string;
  dueAt: Date;
  channels: Array<"email" | "whatsapp" | "sms" | "in_app">;
  metadata?: Record<string, string>;
};

export type ReminderScheduleResult = {
  provider: string;
  status: "mock_scheduled" | "scheduled";
  externalReminderId: string;
  detail: string;
};

export type NotificationProvider = {
  scheduleReminder(input: ReminderScheduleInput): Promise<ReminderScheduleResult>;
};

export class MockNotificationProvider implements NotificationProvider {
  async scheduleReminder(input: ReminderScheduleInput): Promise<ReminderScheduleResult> {
    return {
      provider: "mock",
      status: "mock_scheduled",
      externalReminderId: `mock-reminder-${input.claimId}-${input.dueAt.getTime()}`,
      detail: `Mock reminder scheduled for ${input.dueAt.toISOString()} via ${input.channels.join(", ")}.`
    };
  }
}

export class DatabaseNotificationProvider implements NotificationProvider {
  async scheduleReminder(input: ReminderScheduleInput): Promise<ReminderScheduleResult> {
    return {
      provider: "database",
      status: "scheduled",
      externalReminderId: `db-reminder-${input.claimId}-${input.dueAt.getTime()}`,
      detail: `Reminder stored in the database for cron processing at ${input.dueAt.toISOString()}.`
    };
  }
}

export class ProductionNotificationProviderPlaceholder implements NotificationProvider {
  async scheduleReminder(_input: ReminderScheduleInput): Promise<ReminderScheduleResult> {
    void _input;

    if (!process.env.NOTIFICATION_API_KEY) {
      throw new Error("NOTIFICATION_API_KEY is required when CLAIMPILOT_NOTIFICATION_PROVIDER is not mock.");
    }

    throw new Error(
      "Production notifications are not implemented yet. Replace ProductionNotificationProviderPlaceholder with a queue, cron worker, Knock, Novu, Twilio, WhatsApp Business, or email reminder service."
    );
  }
}

export function getNotificationProvider(): NotificationProvider {
  const provider = process.env.CLAIMPILOT_NOTIFICATION_PROVIDER ?? "mock";

  if (provider === "mock") {
    return new MockNotificationProvider();
  }

  if (provider === "database" || provider === "cron") {
    return new DatabaseNotificationProvider();
  }

  return new ProductionNotificationProviderPlaceholder();
}
