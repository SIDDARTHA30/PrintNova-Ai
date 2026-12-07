import { PrismaClient } from '@prisma/client';
import fs from 'fs';

const prisma = new PrismaClient();

async function runCleanupJob() {
  console.log(`[Worker ${new Date().toISOString()}] 🧹 Running PrintNova AI document retention cleanup...`);

  try {
    // 1. Expire un-printed jobs older than 60 minutes
    const cutoff = new Date(Date.now() - 60 * 60 * 1000);

    const expiredJobs = await prisma.printJob.findMany({
      where: {
        status: { in: ['CREATED', 'PENDING_PAYMENT'] },
        createdAt: { lt: cutoff },
      },
      include: { items: { include: { file: true } } },
    });

    for (const job of expiredJobs) {
      await prisma.printJob.update({
        where: { id: job.id },
        data: { status: 'EXPIRED', isDeletedContent: true },
      });

      // Purge binary files
      for (const item of job.items) {
        if (item.file && item.file.storagePath && fs.existsSync(item.file.storagePath)) {
          try {
            fs.unlinkSync(item.file.storagePath);
          } catch (e) {
            console.error(`Failed to unlink file ${item.file.storagePath}:`, e);
          }
          await prisma.fileItem.update({
            where: { id: item.file.id },
            data: { isDeleted: true, deletedAt: new Date() },
          });
        }
      }
    }

    console.log(`[Worker] Expired ${expiredJobs.length} stale print jobs and purged temporary binaries.`);
  } catch (err) {
    console.error('[Worker] Error during cleanup worker execution:', err);
  }
}

// Run every 5 minutes
setInterval(runCleanupJob, 5 * 60 * 1000);
runCleanupJob();
