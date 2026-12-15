import { expect, test } from "@playwright/test"
import {
  dockerExec,
  openRestoreSnapshot,
  safeDockerExec,
  selectRestoreSource,
  triggerRestore,
  waitForRestoreJob,
} from "./ui-support"

const pgCountSql = (customer: string): string =>
  `psql -U chest -d chestdb -t -A -c "SELECT count(*) FROM orders WHERE customer='${customer}';"`

const sqliteCountSql = (name: string): string => `sqlite3 /data/app.db "SELECT count(*) FROM users WHERE name='${name}';"`

const countOf = (container: string, cmd: string): number => Number(safeDockerExec(container, cmd))

test.describe("restore targets and diff preview", () => {
  test("restore preview reports differences against the current state", async ({ browser }) => {
    const context = await browser.newContext()
    try {
      const page = await context.newPage()
      await openRestoreSnapshot(page, "Local")
      await page.getByPlaceholder("Search files…").fill("hostname")
      await expect(page.locator("[data-file-checkbox]")).toHaveCount(1, { timeout: 60_000 })
      await page.locator("[data-file-checkbox]").first().check()
      await page.locator("#restore-target").fill("/restore-diff")
      await expect(page.locator('label[data-path$="etc/hostname"]').getByText("new")).toBeVisible({ timeout: 60_000 })
      await expect(page.getByText("Selected", { exact: true })).toBeVisible()
    } finally {
      await context.close()
    }
  })

  test("restore PostgreSQL database from the snapshot", async ({ browser }) => {
    dockerExec("chest-e2eui-postgres", `psql -U chest -d chestdb -c "DELETE FROM orders WHERE customer='dave';"`)
    expect(countOf("chest-e2eui-postgres", pgCountSql("dave"))).toBe(0)

    const context = await browser.newContext()
    try {
      const page = await context.newPage()
      await openRestoreSnapshot(page, "Local")
      await page.getByRole("tab", { name: "Database" }).click()
      await selectRestoreSource(page, "PostgreSQL")
      await expect(page.getByText("Snapshot dump")).toBeVisible({ timeout: 60_000 })
      await expect(page.locator('[data-database-table="public.orders"]')).toHaveAttribute("data-database-status", "changed", {
        timeout: 120_000,
      })
      await expect(page.locator('[data-database-table="public.orders"]')).toContainText("3 → 2")
      const jobId = await triggerRestore(page)
      await waitForRestoreJob(page, jobId)
    } finally {
      await context.close()
    }

    await expect
      .poll(() => countOf("chest-e2eui-postgres", pgCountSql("dave")), { timeout: 60_000, intervals: [1_000] })
      .toBe(1)
  })

  test("restore SQLite database from the snapshot", async ({ browser }) => {
    dockerExec("chest-e2eui-sqldb", `sqlite3 /data/app.db "DELETE FROM users WHERE name='alice';"`)
    expect(countOf("chest-e2eui-sqldb", sqliteCountSql("alice"))).toBe(0)

    const context = await browser.newContext()
    try {
      const page = await context.newPage()
      await openRestoreSnapshot(page, "Local")
      await page.getByRole("tab", { name: "Database" }).click()
      await selectRestoreSource(page, "SQLite")
      await expect(page.locator('[data-database-table="users"]')).toHaveAttribute("data-database-status", "changed", {
        timeout: 120_000,
      })
      await expect(page.locator('[data-database-table="users"]')).toContainText("3 → 2")
      const jobId = await triggerRestore(page)
      await waitForRestoreJob(page, jobId)
    } finally {
      await context.close()
    }

    await expect
      .poll(() => countOf("chest-e2eui-sqldb", sqliteCountSql("alice")), { timeout: 60_000, intervals: [1_000] })
      .toBe(1)
  })

  test("restore a container volume and show the diff before restoring", async ({ browser }) => {
    dockerExec("chest-e2eui-appvol", `sh -c "echo mutated > /data/hello.txt"`)

    const context = await browser.newContext()
    try {
      const page = await context.newPage()
      await openRestoreSnapshot(page, "Local")
      await page.getByRole("tab", { name: "Container volume" }).click()
      await page.getByPlaceholder("Search files…").fill("hello.txt")
      await expect(page.locator('label[data-path$="/_data/hello.txt"]').getByText("changed")).toBeVisible({ timeout: 60_000 })
      const jobId = await triggerRestore(page)
      await waitForRestoreJob(page, jobId)
    } finally {
      await context.close()
    }

    await expect
      .poll(() => safeDockerExec("chest-e2eui-appvol", "cat /data/hello.txt"), { timeout: 60_000, intervals: [1_000] })
      .toBe("hello from app container")
  })
})
