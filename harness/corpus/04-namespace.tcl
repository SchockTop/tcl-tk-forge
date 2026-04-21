namespace eval ::foo::bar {
    variable counter 0
    proc ::foo::bar::baz {n} {
        return [expr {$n * 2}]
    }
}
