# frozen_string_literal: true

# The plugin tests run against the Ekylibre core: its test helper
# (test/test_helper.rb of the core) boots the application with the plugin, the
# test tenant, the lexicon and the core fixtures. The plugin has no fixtures
# of its own: the records are built in the tests.
#
# From the core: bundle exec ruby -Itest -e "require './test/test_helper'; ARGV.each { |f| require f }" <plugin test files>

# Load support files
Dir["#{File.dirname(__FILE__)}/support/**/*.rb"].sort.each { |f| require f }
