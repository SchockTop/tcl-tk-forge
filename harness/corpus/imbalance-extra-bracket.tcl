# Intentionally malformed: one extra `]` with no matching `[`.
# The scanner should report bracketImbalance = -1.

set x [expr {1 + 2}]]
puts $x
