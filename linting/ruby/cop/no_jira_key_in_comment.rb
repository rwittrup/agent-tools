# frozen_string_literal: true

module RuboCop
  module Cop
    module Personal
      # Flags comments that reference a Jira ticket (e.g. RSP-123). The ticket belongs in the
      # commit or PR title; the comment should say why. Keys come from linting/jira-project-keys.txt.
      class NoJiraKeyInComment < Base
        MSG = "Do not reference Jira ticket `%<ref>s` in a comment. Put it in the commit or PR " \
              "title and keep the comment about why."

        KEYS_FILE = File.expand_path("../../jira-project-keys.txt", __dir__)

        def on_new_investigation
          processed_source.comments.each do |comment|
            ref = pattern.match(comment.text)&.to_s
            add_offense(comment.source_range, message: format(MSG, ref: ref)) if ref
          end
        end

        private

        def pattern
          @pattern ||= begin
            keys = File.readlines(KEYS_FILE).map { |l| l.sub(/#.*/, "").strip }.reject(&:empty?)
            /\b(?:#{keys.map { |k| Regexp.escape(k) }.join('|')})-\d+\b/
          end
        end
      end
    end
  end
end
