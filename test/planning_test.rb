# frozen_string_literal: true

require 'test_helper'

# Ces tests s'exécutent dans le harnais de l'application hôte, pas dans une
# application factice : `require 'test_helper'` résout /app/test/test_helper.rb.
# Voir le README pour la commande.
#
# Ils tiennent lieu de garde-fou d'intégration : l'engine n'ayant aucun modèle,
# ce qui peut casser à la montée de Rails est le montage lui-même — routes,
# navigation, résolution des constantes (Zeitwerk, palier 6.0).
class PlanningTest < Ekylibre::Testing::ApplicationTestCase
  test 'the engine is mounted' do
    assert_kind_of Module, Planning
    assert_equal Pathname.new(Planning::Engine.root), Planning.root
  end

  test 'the engine mounts its routes' do
    paths = Rails.application.routes.routes.map { |route| route.path.spec.to_s }
    assert paths.any? { |path| path.start_with?('/planning') },
           'aucune route montée sous /planning'
  end

  test 'the engine extends the navigation tree' do
    assert_includes Ekylibre::Navigation.tree.children.map(&:name), :planning
  end

  # Zeitwerk (palier Rails 6.0) refuse un fichier dont le chemin ne correspond
  # pas à la constante qu'il définit. Nommer les constantes ici fait échouer le
  # test plutôt que le boot, et le message dit lequel a dérivé.
  test 'every constant resolves from its own path' do
    names = %w[
      Planning::ApplicationController
      Planning::TechnicalItinerariesController
      Planning::InterventionTemplatesController
      Planning::Interventions::ProductPlanningController
      Planning::TechnicalItineraryLists
      Planning::InterventionTemplateLists
      Planning::Forms::BaseHelper
      Backend::SchedulingsHelper
      Backend::Cells::PlanningChargesByActivityCellsController
      ScenarioExportJob
    ]

    missing = names.reject { |name| name.safe_constantize }
    assert_empty missing, "constantes introuvables : #{missing.join(', ')}"
  end
end
