import { Skeleton } from "@/components/ui/skeleton"
import * as styles from "./page.styles"

const skeletonWidths = ["100%", "82%", "92%", "64%", "78%", "55%"]

const FileSkeleton = () => (
  <div className={styles.skeletonList}>
    {skeletonWidths.map((width) => (
      <Skeleton key={width} style={{ width }} className={styles.skeletonRow} />
    ))}
  </div>
)

export { FileSkeleton }
