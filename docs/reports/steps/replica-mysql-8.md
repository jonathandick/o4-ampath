# The replica on MySQL 8.0.46

Step B of [the chart's design](../../design/chart-from-the-replica.md). Made-up patients only. **Begun; what follows was written before anything was run on 8.0.46.**

## The prediction, written first

**The step's own:** AMPATH's programs run to their end on 8.0.46 with the same things supplied as on 5.7.44, and no cell differs.

**After reading the programs and before running them, that is expected to fail in one place.** `functions/get_arv_names.sql` marks the edge of a word as `[[:<:]]` and `[[:>:]]` in twenty patterns. MySQL took a new library for patterns in 8.0.4, and by its manual that library does not know those marks and there is no setting to have the old one back. The monthly program calls the function (its lines 358 and 412); neither summary program does. So: the HIV summary is expected to run, and no cell of it to differ; the monthly dataset is expected to be refused.
