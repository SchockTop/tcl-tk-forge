# Intentionally malformed: a proc body missing its closing brace.
# The scanner should report braceImbalance = +1.

proc greet {name} {
    puts "Hello, $name!"
    if {$name eq ""} {
        puts "no name given"
    }
# missing final `}` below
