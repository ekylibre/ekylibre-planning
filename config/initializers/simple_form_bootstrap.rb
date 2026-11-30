# frozen_string_literal: true

# SimpleForm wrappers of the planning forms (Bootstrap 5 classes of the core)
SimpleForm.setup do |config|
  # Checkbox inline with its label (batch planting of the scenario plots)
  config.wrappers :inline_checkbox, tag: 'div', class: 'field-group', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.wrapper tag: 'div', class: 'field-controls' do |ba|
      ba.use :label_input, class: 'checkbox inline'
      ba.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
      ba.use :hint, wrap_with: { tag: 'p', class: 'form-text' }
    end
  end

  # Hint above the input (the delays between the interventions of an itinerary)
  config.wrappers :top_hint, tag: 'div', class: 'field-group', error_class: 'error' do |b|
    b.use :html5
    b.use :placeholder
    b.use :label
    b.wrapper tag: 'div', class: 'field-controls' do |ba|
      ba.use :hint, wrap_with: { tag: 'p', class: 'form-text' }
      ba.use :input, error_class: 'is-invalid'
      ba.use :error, wrap_with: { tag: 'span', class: 'invalid-feedback' }
    end
  end
end
