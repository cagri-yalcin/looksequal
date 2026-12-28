require 'json'
STDIN.each_line do |line|
  stored, sent = JSON.parse(line)
  puts stored == sent ? 'yes' : 'no'
end
