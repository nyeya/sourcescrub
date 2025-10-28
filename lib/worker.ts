import { jobManager } from "./job-manager"
import { ZipHandler } from "./zip-handler"
import { storeProcessedFile } from "./download-store"
import type { JobResult } from "./types"

export async function processArchive(jobId: string, file: File, settings?: any): Promise<void> {
  try {
    // Update job status
    jobManager.updateJob(jobId, {
      status: "processing",
      progress: 0,
    })

    // Read file buffer
    const arrayBuffer = await file.arrayBuffer()

    // Process zip
    const zipHandler = new ZipHandler()
    // Optionally pass settings to zipHandler if needed in future
    const { outputZip, files } = await zipHandler.processZip(
      arrayBuffer,
      (progress, currentFile, processedCount, totalCount) => {
        jobManager.updateJob(jobId, {
          progress,
          currentFile,
          processedFiles: processedCount,
          totalFiles: totalCount,
        })
      },
      settings // <-- pass settings if needed
    )

    // Generate output buffer
    const outputBuffer = await zipHandler.generateZipBuffer(outputZip)

  // Store processed file (persist to disk)
  await storeProcessedFile(jobId, outputBuffer)

    // Calculate totals
    const totalOriginalSize = files.reduce((sum, f) => sum + f.originalSize, 0)
    const totalProcessedSize = files.reduce((sum, f) => sum + f.processedSize, 0)
    const totalCommentsRemoved = files.reduce((sum, f) => sum + f.commentsRemoved, 0)

    // Store result
    const result: JobResult = {
      jobId,
      files,
      totalOriginalSize,
      totalProcessedSize,
      totalCommentsRemoved,
      downloadUrl: `/api/jobs/${jobId}/download`,
    }

    jobManager.setJobResult(jobId, result)

    // Update job status
    jobManager.updateJob(jobId, {
      status: "completed",
      progress: 100,
      completedAt: new Date(),
    })
  } catch (error) {
    console.error(`[SS] Worker error for job ${jobId}:`, error)
    jobManager.updateJob(jobId, {
      status: "failed",
      error: error instanceof Error ? error.message : "Unknown error",
    })
  }
}
