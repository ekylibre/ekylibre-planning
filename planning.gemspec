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

  s.files = Dir['{app,config,db,lib}/**/*', 'MIT-LICENSE', 'Rakefile', 'README.rdoc']
  s.test_files = Dir['test/**/*']

  s.required_ruby_version = '>= 2.6.6'

  # La borne haute reste large : le plugin suit l'application, qui vise
  # Rails 8.1 (ADR-6.5). `~> 5.2` bloquait la résolution dès le premier
  # palier alors que le code n'a aucun couplage aux internes d'ActiveRecord.
  s.add_dependency 'rails', '>= 5.2', '< 9'

  # coffee-rails 4.2.2 (la version résolue par l'application) déclare déjà
  # `railties >= 4.0` sans borne haute : elle ne bloque aucun palier, et la
  # borne reste donc ouverte jusqu'à la série 5. Les 17 fichiers .coffee
  # restent en place — le pipeline Sprockets est gelé jusqu'à sa disparition
  # avec le front (lot G du plan v6), pas réécrit ici.
  s.add_dependency 'coffee-rails', '>= 4.1', '< 6'
  s.add_dependency 'jbuilder', '>= 2.0', '< 3'
  s.add_dependency 'lodash-rails'
  s.add_dependency 'onoma'
  s.add_dependency 'sassc-rails', '>= 2.0', '< 3'
  s.add_dependency 'vuejs-rails'

  # factory_bot était déclarée en dépendance d'exécution : elle était donc
  # embarquée en production alors qu'elle ne sert qu'aux tests.
  s.add_development_dependency 'factory_bot'
end
