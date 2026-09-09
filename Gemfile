# frozen_string_literal: true

source 'https://rubygems.org'

# Declare your gem's dependencies in planning.gemspec.
# Bundler will treat runtime dependencies like base dependencies, and
# development dependencies will be added by default to the :development group.
gemspec

# Plus de borne haute : l'application vise Ruby 3.3 (lot B.1 du plan v6) et le
# plugin doit pouvoir la suivre. La version plancher est déclarée dans le
# gemspec (required_ruby_version).

gem 'pg', '~> 1.0' # Needed for some tasks

gem 'simple_form', '>= 4.0', '< 6'

group :development, :test do
  gem 'pry-byebug'
end

group :test do
  gem 'factory_bot'
  gem 'rspec-rails'
  gem 'byebug'
  gem 'faker'
  gem 'guard-rspec'
  gem 'haml-rails', '>= 1.0'

  gem 'code_string', '>= 0.0.1'
end

# Declare any dependencies that are still in development here instead of in
# your gemspec. These might include edge Rails or gems from your path or
# Git. Remember to move these dependencies to your gemspec before releasing
# your gem to rubygems.org.

# To use a debugger
# gem 'byebug', group: [:development, :test]
