import { requireAdmin } from '@/lib/server/auth'
import { COLLECTIONS, byString, listApi } from '@/lib/server/data'
import { handle, json } from '@/lib/server/http'
import { siteCol } from '@/lib/server/site'

/** Admin: every consultation booking. */
export const GET = handle(async (req) => {
  await requireAdmin(req)
  const items = await listApi(siteCol(COLLECTIONS.consultationBookings))
  items.sort(byString('created_at', 'desc'))
  return json(items)
})
