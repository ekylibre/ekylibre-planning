# frozen_string_literal: true

module Backend
  module InterventionTemplatesHelper
    def procedure_parameters(procedure)
      procedure.parameters.map do |p|
        next if p.class == Procedo::Procedure::GroupParameter || p.target?

        { name: p.human_name,
          expression: p.scope_hash,
          type: p.name,
          unities: list_of_unities(p),
          is_tool_or_doer: p.tool? || p.doer? }
      end.compact
    end

    def list_of_unities(param)
      if param.tool? || param.doer?
        { human_name: :unit.tl, name: :unit }
      else
        param.handlers.map do |handler|
          if handler.population?
            { human_name: Onoma::Unit.find(:unity).human_name, name: handler.name }
          elsif handler.widget == :number
            unit = handler.unit? ? handler.unit : Onoma::Unit.find(:unity)
            { human_name: "#{unit.symbol} (#{handler.human_name})", name: handler.name }
          end
        end
      end
    end

    def association_activities_list
      # The name of the activity is given with the record: as_json serializes
      # the columns, not the activity_label accessor
      @intervention_template.association_activities.map do |a|
        a.as_json.merge('activity_label' => a.activity&.name)
      end.to_json
    end

    def product_parameters_list
      # The attributes of the parameters give an empty product_name
      @intervention_template.product_parameters.map do |i|
        i.as_json.merge('product_name' => i.product_nature_variant&.name || i.product_nature&.name || '')
      end.to_json
    end

    def product_parameter_picto(variant)
      pictogram = if variant&.pictogram&.present?
                    variant.pictogram
                  elsif variant&.category&.pictogram&.present?
                    variant.category.pictogram
                  else
                    'question'
                  end

      content_tag(:div, '', class: ['picto', "picto-#{pictogram}"])
    end

    def product_parameter_name_link(product_parameter)
      procedure_name = product_parameter.procedure['name']

      if product_nature_variant = product_parameter.product_nature_variant
        link_to(procedure_name,
                { controller: "backend/#{product_nature_variant.class.table_name}",
                  action: :show,
                  id: product_nature_variant.id })
      end
    end
  end
end
