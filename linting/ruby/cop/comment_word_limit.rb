# frozen_string_literal: true

module RuboCop
  module Cop
    module Personal
      # Flags a block of consecutive comment lines longer than +Max+ words.
      # Rationale: long comments tend to narrate the code; prefer self-documenting names.
      # Directive comments (magic comments, rubocop:, :nodoc:, shebang, annotaterb) are ignored.
      # The offense spans the whole block so callers can match it against changed lines.
      class CommentWordLimit < Base
        MSG = "Comment is %<count>d words (max %<max>d). Shorten it, or rename code so it needs no comment."

        IGNORED = /\A#\s*(?:frozen_string_literal:|encoding:|rubocop:|:nodoc:|:doc:|typed:|== Schema|!)/

        def on_new_investigation
          blocks.each do |comments|
            count = comments.sum { |c| prose_words(c) }
            next if count <= max

            range = comments.first.source_range.join(comments.last.source_range)
            add_offense(range, message: format(MSG, count: count, max: max))
          end
        end

        private

        # YARD tag lines (@param, @return, ...) are structured docs, not narration.
        def prose_words(comment)
          text = comment.text.sub(/\A#+\s*/, "")
          text.start_with?("@") ? 0 : text.split.size
        end

        def max
          cop_config.fetch("Max", 20)
        end

        def blocks
          processed_source.comments
                          .reject { |c| c.text.match?(IGNORED) }
                          .slice_when { |a, b| b.loc.line != a.loc.line + 1 }
                          .to_a
        end
      end
    end
  end
end
