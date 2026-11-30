# frozen_string_literal: true

module Planning
  class Engine < ::Rails::Engine
    CELL_TYPES = %i[planning_charges_by_activity planning_charges_by_nature_tool planning_charges_by_nature_input].freeze

    initializer :i18n do |app|
      app.config.i18n.load_path += Dir[Planning::Engine.root.join('config', 'locales', '**', '*.yml')]
    end

    # JavaScript modules (app/assets/javascripts/planning, Vue 2 in
    # vendor/assets/javascripts/planning) pinned in the import map of the
    # application, imported by the planning layout
    initializer 'planning.importmap', before: 'importmap' do |app|
      app.config.importmap.paths << root.join('config', 'importmap.rb')
      app.config.importmap.cache_sweepers << root.join('app', 'assets', 'javascripts')
    end

    config.after_initialize do |app|
      # The core initializers set these lists: complete them afterwards
      types = app.config.x.beehive.cell_controller_types
      app.config.x.beehive.cell_controller_types = (Array(types) + CELL_TYPES).uniq

      # Stylesheets added to the tekyla theme (built by Dart Sass with the
      # theme variables): the only theme importing the plugin addons
      Ekylibre::Extension.insert_css_file('planning', themes: 'tekyla')
    end

    initializer :extend_navigation do |_app|
      Planning::ExtNavigation.add_navigation_xml_to_existing_tree
    end
  end
end
