import { $ } from "bun"
import { logger } from "../utils/logger"

const runContainerAction = async (name: string, action: string, done: string): Promise<void> => {
  try {
    await $`docker ${action} ${name}`.quiet()
    logger.info({ container: name }, `container ${done}`)
  } catch (err) {
    logger.error({ container: name, err }, `failed to ${action} container`)
    throw err
  }
}

const stopContainers = async (names: string[]): Promise<void> => {

  for (const name of names) {
    await runContainerAction(name, "stop", "stopped")
  }
}

const startContainers = async (names: string[]): Promise<void> => {

  for (const name of names) {
    await runContainerAction(name, "start", "started")
  }
}

const isContainerRunning = async (name: string): Promise<boolean> => {
  try {
    const result = await $`docker inspect -f {{.State.Running}} ${name}`.quiet().text()
    return result.trim() === "true"
  } catch (err) {
    logger.debug({ container: name, err }, "failed to inspect container state")
    return false
  }
}

const ensureContainersStarted = async (containers: string[] | undefined): Promise<void> => {
  if (!containers?.length) return
  try {
    await startContainers(containers)
  } catch {
    logger.debug("container restart (best-effort) failed")
  }
}

const stopBackupContainers = async (containers: string[] | undefined, errors: string[]): Promise<void> => {
  if (!containers?.length) return
  try {
    await stopContainers(containers)
  } catch (err) {
    errors.push(`Failed to stop containers: ${String(err)}`)
  }
}

const startBackupContainers = async (containers: string[] | undefined, errors: string[]): Promise<void> => {
  if (!containers?.length) return
  try {
    await startContainers(containers)
  } catch (err) {
    errors.push(`Failed to start containers: ${String(err)}`)
  }
}

export { stopContainers, startContainers, isContainerRunning, ensureContainersStarted, stopBackupContainers, startBackupContainers }
