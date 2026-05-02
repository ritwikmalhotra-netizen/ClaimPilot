import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getEmailProvider } from "@/lib/integrations";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  return processDueReminders(request);
}

export async function POST(request: NextRequest) {
  return processDueReminders(request);
}

async function processDueReminders(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const dueReminders = await prisma.followUpReminder.findMany({
    where: {
      completed: false,
      dueAt: {
        lte: new Date()
      }
    },
    include: {
      claim: {
        include: {
          user: true
        }
      }
    },
    orderBy: {
      dueAt: "asc"
    },
    take: 25
  });

  const emailProvider = getEmailProvider();
  const processed: string[] = [];

  for (const reminder of dueReminders) {
    if (reminder.claim.user.notificationEmail) {
      await emailProvider.sendEmail({
        to: reminder.claim.user.email,
        from: process.env.CLAIMPILOT_EMAIL_FROM,
        subject: `ClaimPilot follow-up due: ${reminder.claim.brand} ${reminder.claim.productName}`,
        text: buildReminderEmail(reminder)
      });
    }

    await prisma.$transaction([
      prisma.followUpReminder.update({
        where: { id: reminder.id },
        data: { completed: true }
      }),
      prisma.claim.update({
        where: { id: reminder.claimId },
        data: {
          status: "FOLLOW_UP_DUE",
          nextRecommendedAction: "Review and approve the prepared follow-up message"
        }
      }),
      prisma.timelineEvent.create({
        data: {
          claimId: reminder.claimId,
          title: "Follow-up reminder due",
          description: `ClaimPilot processed reminder: ${reminder.title}.`,
          type: "reminder"
        }
      })
    ]);

    processed.push(reminder.id);
  }

  return NextResponse.json({
    ok: true,
    processedCount: processed.length,
    processed
  });
}

function isAuthorized(request: NextRequest) {
  const configuredSecret = process.env.CRON_SECRET;

  if (!configuredSecret) {
    return process.env.NODE_ENV !== "production";
  }

  const authHeader = request.headers.get("authorization");
  const querySecret = request.nextUrl.searchParams.get("secret");

  return authHeader === `Bearer ${configuredSecret}` || querySecret === configuredSecret;
}

function buildReminderEmail(reminder: {
  title: string;
  dueAt: Date;
  claim: {
    id: string;
    brand: string;
    productName: string;
    nextRecommendedAction: string | null;
  };
}) {
  return `Hello,

This is your ClaimPilot reminder for ${reminder.claim.brand} ${reminder.claim.productName}.

Reminder: ${reminder.title}
Due date: ${reminder.dueAt.toDateString()}
Recommended action: ${reminder.claim.nextRecommendedAction ?? "Review the claim workspace and approve the next prepared message."}

Open your claim dashboard to review the timeline and prepared drafts before sending anything.

ClaimPilot helps prepare and organize warranty claim communication. It is not a law firm and does not guarantee outcomes.`;
}
