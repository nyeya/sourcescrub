import type { JobStatus, JobResult } from "./types"

/**** Simple in-memory JobManager for development/testing. We keep the
 maps as instance properties so the class is self-contained. We attach
 the singleton instance to globalThis so it survives Next.js HMR in dev.****/

export class JobManager {
  private jobs = new Map<string, JobStatus>()
  private results = new Map<string, JobResult>()

  createJob(): string {
    const jobId = this.generateJobId()

    const job: JobStatus = {
      id: jobId,
      status: "pending",
      progress: 0,
      totalFiles: 0,
      processedFiles: 0,
      createdAt: new Date(),
    }

    this.jobs.set(jobId, job)

    return jobId
  }

  getJob(jobId: string): JobStatus | null {
    return this.jobs.get(jobId) || null
  }

  updateJob(jobId: string, updates: Partial<JobStatus>): void {
    const job = this.jobs.get(jobId)
    if (job) {
      this.jobs.set(jobId, { ...job, ...updates })
    }
  }

  setJobResult(jobId: string, result: JobResult): void {
    this.results.set(jobId, result)
  }

  getJobResult(jobId: string): JobResult | null {
    return this.results.get(jobId) || null
  }

  deleteJob(jobId: string): void {
    this.jobs.delete(jobId)
    this.results.delete(jobId)
  }

  private generateJobId(): string {
    return `job_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`
  }

  // Cleanup old jobs
  cleanup(maxAge: number = 24 * 60 * 60 * 1000): void {
    const now = Date.now()
    for (const [jobId, job] of this.jobs.entries()) {
      if (now - job.createdAt.getTime() > maxAge) {
        this.deleteJob(jobId)
      }
    }
  }
}

// Store singleton on globalThis so it survives Next.js HMR in dev
const g = globalThis as unknown as { __sourcescrub_jobManager?: JobManager }
if (!g.__sourcescrub_jobManager) {
  g.__sourcescrub_jobManager = new JobManager()
  // eslint-disable-next-line no-console
  console.debug("[SS] Created global jobManager singleton")
}

export const jobManager = g.__sourcescrub_jobManager
