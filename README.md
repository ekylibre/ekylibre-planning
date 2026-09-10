# Ekylibre Planning

This sub-project uses MIT-LICENSE. <br>

## Installation (from version 1.0)

Add the gem in your ekylibre gemfile :
```
  gem 'planning', git: 'git@gitlab.com:ekylibre/ekylibre-planning.git'
  gem 'vuejs-rails'
```
or in development mode, you can clone the repository in 'planning' folder near ekylibre and then add in your ekylibre gemfile :
```
  gem 'planning', path: '../ekylibre-planning'
  gem 'vuejs-rails'
```

## Routes, Navigation , Controllers & Views

Routes, navigation and rights relatives to this plugins is in config folder

Controllers and Views is in app/views and app/controllers folders

## Models, Services, API

This elements are manage by Ekylibre Core. If you need some improvement, you have to fork or open a branch in ekylibre core project.

## Testing

Les tests s'exécutent **dans le harnais de l'application hôte**, pas dans une
application factice. L'engine n'a aucun modèle : tout ce qu'il manipule
(`InterventionTemplate`, `TechnicalItinerary`, `Scenario`…) appartient au cœur
d'Ekylibre, avec son tenant de test et son lexique. Une application factice
devrait les redéclarer — c'est ce que faisait `spec/dummy`, dont le schéma
s'est figé en 2018 et dont les migrations sont devenues invalides dès
Rails 5.0. Il a été retiré avec la suite RSpec qui en dépendait.

Monter le plugin en local dans le `Gemfile.local` de l'application :

```ruby
gem 'planning', path: '/ekylibre-plugins/ekylibre-planning'
```

puis, depuis le conteneur de développement :

```bash
docker compose -f docker/dev/docker-compose.yml exec -T -e RAILS_ENV=test app \
  bash -lc 'cd /app && bundle exec ruby -Itest \
  /ekylibre-plugins/ekylibre-planning/test/planning_test.rb'
```

`require 'test_helper'` résout alors `/app/test/test_helper.rb`, et la classe
de base est `Ekylibre::Testing::ApplicationTestCase`.

La suite est délibérément courte et porte sur ce qui casse à la montée de
Rails : le montage de l'engine (routes, navigation, résolution des constantes
sous Zeitwerk) et le job d'export, seul endroit du plugin qui écrit en base.
