foreach item $list {
    if {$item eq ""} continue
    switch -- $item {
        a { puts alpha }
        default { puts other }
    }
}
