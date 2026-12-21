import { Hono } from "hono"
import { BandwidthSchema } from "../lib/validation"
import { getBandwidth, updateBandwidth } from "../lib/store"
import { validateBody } from "../lib/routes"

const bandwidth = new Hono()

bandwidth.get("/", (c) => {
  const data = getBandwidth()
  return c.json({ success: true, data })
})

bandwidth.put("/", async (c) => {
  const result = await validateBody(BandwidthSchema, c)
  if (!result.ok) return result.error
  const updated = updateBandwidth(result.data)
  return c.json({ success: true, data: updated })
})

export { bandwidth }
