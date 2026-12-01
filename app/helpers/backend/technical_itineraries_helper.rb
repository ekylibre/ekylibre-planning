# frozen_string_literal: true

module Backend
  module TechnicalItinerariesHelper
    def itinerary_templates_list
      itinerary_templates = @technical_itinerary.itinerary_templates.includes(:intervention_template)
      itinerary_templates = @technical_itinerary.itinerary_templates if itinerary_templates.empty?

      # The attributes of the intervention template are given with the
      # record: as_json serializes the columns, not the accessors of the model
      itinerary_templates.map do |i|
        i.as_json.merge(
          'intervention_template_name' => i.intervention_template&.name,
          'is_planting' => i.intervention_template&.planting?,
          'is_harvesting' => i.intervention_template&.harvesting?,
          'procedure_name' => i.intervention_template&.procedure_name
        )
      end.to_json
    end
  end
end
