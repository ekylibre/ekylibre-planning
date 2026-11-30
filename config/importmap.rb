# frozen_string_literal: true

# Import map pins of the planning plugin, drawn into the application import
# map (see Planning::Engine). The modules are imported by the planning layout
# (layouts/assets_injection_layout).

# Vue 2.7.16, official ES module build with the template compiler
# (dist/vue.esm.browser.min.js): the forms and the calendar use in-DOM templates
pin 'vue', to: 'planning/vue.esm.browser.min.js', preload: false # @2.7.16

pin_all_from Planning::Engine.root.join('app', 'assets', 'javascripts', 'planning'), under: 'planning', preload: false
