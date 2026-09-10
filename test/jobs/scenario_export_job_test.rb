# frozen_string_literal: true

require 'test_helper'

# ScenarioExportJob créait son document via les attributs de Paperclip
# (`file:` un StringIO, nom sous `file_file_name:`). Le lot A.3 de
# l'application ayant retiré Paperclip et supprimé ces colonnes, le job levait
# sur toute exportation sans qu'aucun test ne le voie. Celui-ci couvre le
# chemin porté vers Active Storage.
class ScenarioExportJobTest < Ekylibre::Testing::ApplicationTestCase
  setup do
    @job = ScenarioExportJob.new
  end

  teardown do
    @documents.to_a.each(&:destroy) if defined?(@documents)
  end

  test 'builds a persisted document from CSV data' do
    document = build_document('plan_de_charge.csv', "a;b;c\n1;2;3\n", 'csv')

    assert document.persisted?
    assert document.file.attached?
    assert_equal 'plan_de_charge.csv', document.file_file_name
    assert_equal 12, document.file_file_size
  end

  test 'the attached content is readable back' do
    document = build_document('plan_de_charge.csv', "a;b;c\n1;2;3\n", 'csv')

    content = document.with_file_path { |path| File.read(path) }
    assert_equal "a;b;c\n1;2;3\n", content
  end

  test 'each document gets its own key' do
    first = build_document('plan.csv', 'x', 'csv')
    second = build_document('plan.csv', 'y', 'csv')

    refute_equal first.key, second.key
  end

  # Le content_type déclaré reste indicatif sous Rails 5.2 : ActiveStorage
  # écrase celui qu'on lui passe par celui qu'il déduit du contenu. Le test
  # constate ce comportement — il devra être revu au palier 6.0, où
  # `identify: false` permettra d'imposer le type.
  test 'the content type is derived from the content, not from the format' do
    document = build_document('plan_de_charge.csv', "a;b;c\n", 'csv')

    assert_equal 'text/csv', document.file_content_type
  end

  private

    def build_document(filename, data, format)
      @documents ||= []
      document = @job.send(:build_document, filename, data, format)
      @documents << document
      document
    end
end
