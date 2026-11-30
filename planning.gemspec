# frozen_string_literal: true

$LOAD_PATH.push File.expand_path('lib', __dir__)

# Maintain your gem's version:
require 'planning/version'

# Describe your gem and declare its dependencies:
Gem::Specification.new do |s|
  s.name        = 'planning'
  s.version     = Planning::VERSION
  s.authors     = ['Ekylibre']
  s.email       = ['dev@ekylibre.com']
  s.homepage    = 'https://ekylibre.com'
  s.summary     = 'Planning gem for ekylibre'
  s.description = 'Planning gem for ekylibre'
  s.license     = 'MIT'

  s.required_ruby_version = '>= 3.2'

  s.files = Dir['{app,config,db,lib,vendor}/**/*', 'MIT-LICENSE', 'Rakefile', 'README.md']

  # The JavaScript (import map modules, Vue 2 vendored in vendor/javascript)
  # and the stylesheets (built by Dart Sass with the core theme) need no gem
  s.add_dependency 'jbuilder'
  s.add_dependency 'onoma'
  s.add_dependency 'rails', '>= 7.2'
end
