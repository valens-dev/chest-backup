import { execSync } from "node:child_process"
import { expect, type BrowserContext, type Page } from "@playwright/test"
import type { RestoreJobStartResponse, RestoreJobStatusResponse } from "./types"

const S3_LIST_SCRIPT = `
import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";
const client = new S3Client({
  region: "garage",
  credentials: { accessKeyId: "GKe2eAccess", secretAccessKey: "chest-e2e-secret-key-0123456789abcdef" },
  endpoint: "http://garage:3900",
  forcePathStyle: true,
});
const result = await client.send(new ListObjectsV2Command({ Bucket: "backups", Prefix: "backups/", MaxKeys: 1000 }));
console.log(String((result.Contents ?? []).length));
`

const dockerExec = (container: string, cmd: string): string =>
  execSync(`docker exec ${container} ${cmd}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()

const safeDockerExec = (container: string, cmd: string): string => {
  try {
    return dockerExec(container, cmd)
  } catch (err) {
    console.warn("docker exec failed during polling", container, cmd, err)
    return ""
  }
}

const s3ListCount = async (): Promise<number> => {
  try {
    const encoded = Buffer.from(S3_LIST_SCRIPT, "utf8").toString("base64")
    const out = execSync(`docker exec chest-e2eui-app sh -c 'bun -e "$(printf %s ${encoded} | base64 -d)"'`, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim()
    return Number(out) || 0
  } catch (err) {
    console.warn("s3 list count failed", err)
    return 0
  }
}

const selectType = async (page: Page, value: string): Promise<void> => {
  const firstSelect = page.locator("select").first()
  await firstSelect.selectOption(value)
}

const groupInput = (page: Page, label: string): ReturnType<Page["locator"]> =>
  page.locator(`css=div >> text="${label}"`).locator("..").locator("input")

const addSource = async (page: Page, fill: (page: Page) => Promise<void>): Promise<void> => {
  await page.goto("/sources/new")
  await fill(page)
  await page.getByRole("button", { name: "Create" }).click()
  await page.waitForSelector("text=Manage backup sources", { timeout: 60_000 })
}

const addDestination = async (page: Page, fill: (page: Page) => Promise<void>): Promise<void> => {
  await page.goto("/destinations/new")
  await fill(page)
  await page.getByRole("button", { name: "Create" }).click()
  await page.waitForSelector("text=Manage backup destinations", { timeout: 60_000 })
}

const waitForFiles = async (container: string, path: string): Promise<number> => {

  for (let i = 0; i < 30; i++) {
    const count = Number(dockerExec(container, `find ${path} -type f | wc -l`))
    if (count >= 2) return count
    await new Promise((resolve) => setTimeout(resolve, 1_000))
  }
  return Number(dockerExec(container, `find ${path} -type f | wc -l`))
}

const destIdByName = async (page: Page, name: string): Promise<string> => {
  const options = page.locator("#restore-dest option")

  for (let i = 0; i < (await options.count()); i++) {
    if ((await options.nth(i).textContent())?.includes(name)) return (await options.nth(i).getAttribute("value")) ?? ""
  }
  throw new Error(`destination "${name}" not found in restore dropdown`)
}

const waitForRestoredFile = async (container: string, path: string): Promise<number> => {

  for (let i = 0; i < 30; i++) {
    const count = Number(dockerExec(container, `find ${path} -type f | wc -l`))
    if (count > 0) return count
    await new Promise((resolve) => setTimeout(resolve, 1_000))
  }
  return 0
}

const openRestoreSnapshot = async (page: Page, destName: string): Promise<string> => {
  await page.goto("/restore")
  const destId = await destIdByName(page, destName)
  await page.locator("#restore-dest").selectOption(destId)
  await expect(page.locator('#restore-snapshot option:not([value=""])')).toHaveCount(1, { timeout: 60_000 })
  const snapshotValue = (await page.locator('#restore-snapshot option:not([value=""])').getAttribute("value")) ?? ""
  await page.locator("#restore-snapshot").selectOption(snapshotValue)
  return snapshotValue
}

const triggerRestore = async (page: Page): Promise<string> => {
  await expect(page.getByRole("button", { name: /^Restore/ }).first()).toBeEnabled({ timeout: 60_000 })
  const responsePromise = page.waitForResponse(
    (response) => response.url().endsWith("/api/restores") && response.request().method() === "POST",
  )
  await page.getByRole("button", { name: /^Restore/ }).first().click()
  await page.getByRole("dialog").getByRole("button", { name: "Restore" }).click()
  const response = await responsePromise
  const body = (await response.json()) as RestoreJobStartResponse
  return body.data?.id ?? ""
}

const waitForRestoreJob = async (page: Page, jobId: string): Promise<void> => {
  await expect
    .poll(
      async () => {
        const body = await page.evaluate(async (id) => {
          const response = await fetch(`/api/restores/jobs/${id}`)
          return (await response.json()) as RestoreJobStatusResponse
        }, jobId)
        return body.data?.status ?? "unknown"
      },
      { timeout: 180_000, intervals: [1_000] },
    )
    .not.toBe("running")
}

const selectRestoreSource = async (page: Page, text: string): Promise<void> => {
  const options = page.locator("#restore-source option")
  await expect(options.nth(1)).toHaveCount(1, { timeout: 60_000 })
  const option = options.filter({ hasText: text }).first()
  await expect(option).toHaveCount(1, { timeout: 60_000 })
  await page.locator("#restore-source").selectOption((await option.getAttribute("value")) ?? "")
}

const restoreFromDestination = async (context: BrowserContext, destName: string, targetPath: string): Promise<void> => {
  const page = await context.newPage()
  try {
    await openRestoreSnapshot(page, destName)

    await page.getByPlaceholder("Search files…").fill("hostname")
    await expect(page.locator("[data-file-checkbox]")).toHaveCount(1, { timeout: 60_000 })
    await page.locator("[data-file-checkbox]").first().check()

    await page.locator("#restore-target").fill(targetPath)
    const jobId = await triggerRestore(page)
    await waitForRestoreJob(page, jobId)
  } finally {
    await page.close()
  }
}

export {
  dockerExec,
  safeDockerExec,
  s3ListCount,
  selectType,
  groupInput,
  addSource,
  addDestination,
  waitForFiles,
  destIdByName,
  waitForRestoredFile,
  openRestoreSnapshot,
  triggerRestore,
  waitForRestoreJob,
  selectRestoreSource,
  restoreFromDestination,
}
