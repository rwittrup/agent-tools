# frozen_string_literal: true

module RuboCop
  module Cop
    module Personal
      # Flags TODO comments. Do the work now, or raise it with the user instead of leaving a marker.
      class NoTodoComment < Base
        MSG = "Do not leave TODO comments. Do the work now, or raise it with the user."

        def on_new_investigation
          processed_source.comments.each do |comment|
            add_offense(comment.source_range) if comment.text.match?(/\bTODO\b/)
          end
        end
      end
    end
  end
end
