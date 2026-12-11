import type { AssessmentQuestion, Response } from './assessment'
import { quantityInUnit } from './quantity'

export function QuestionFields({
  question,
  response,
  change,
  disabled = false,
}: {
  question: AssessmentQuestion
  response: Response
  change: (value: Response) => void
  disabled?: boolean
}) {
  const selected = Array.isArray(response) ? response : []
  const invalid =
    question.kind === 'number' &&
    typeof response === 'string' &&
    response.trim().length > 0 &&
    quantityInUnit(response, question.unit) === null
  return (
    <fieldset className="learning-question" disabled={disabled}>
      <legend>{question.prompt}</legend>
      {question.kind === 'number' ? (
        <label className="learning-numeric">
          <span>{question.unit ? `Answer (${question.unit})` : 'Answer'}</span>
          <input
            inputMode="decimal"
            value={typeof response === 'string' ? response : ''}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `quantity-${question.id}` : undefined}
            onChange={(event) => change(event.currentTarget.value)}
            placeholder="Enter a number"
          />
          {invalid && (
            <span id={`quantity-${question.id}`} className="learning-dir">
              {question.unit
                ? `Enter a number in ${question.unit} or add a compatible unit.`
                : 'Enter a number with no unit.'}
            </span>
          )}
        </label>
      ) : question.kind === 'sequence' ? (
        <>
          <p className="learning-dir">
            Choose each step in order. Select a numbered step to undo it and all later steps.
          </p>
          <div className="learning-choices">
            {question.choices.map((choice, index) => {
              const position = selected.indexOf(index)
              return (
                <button
                  className="learning-choice"
                  key={choice}
                  type="button"
                  aria-pressed={position >= 0}
                  onClick={() =>
                    change(position >= 0 ? selected.slice(0, position) : [...selected, index])
                  }
                >
                  <span className="learning-order" aria-hidden="true">
                    {position >= 0 ? position + 1 : '–'}
                  </span>
                  {position >= 0 && <span className="learning-sr">Step {position + 1}. </span>}
                  {choice}
                </button>
              )
            })}
          </div>
        </>
      ) : (
        <div className="learning-choices">
          {question.choices.map((choice, index) => (
            <label className="learning-choice" key={choice}>
              <input
                type={question.kind === 'choice' ? 'radio' : 'checkbox'}
                name={question.id}
                checked={question.kind === 'choice' ? response === index : selected.includes(index)}
                onChange={() =>
                  change(
                    question.kind === 'choice'
                      ? index
                      : selected.includes(index)
                        ? selected.filter((item) => item !== index)
                        : [...selected, index],
                  )
                }
              />
              <span>{choice}</span>
            </label>
          ))}
        </div>
      )}
    </fieldset>
  )
}

export function AnswerFeedback({ question, passed }: { question: AssessmentQuestion; passed: boolean }) {
  return (
    <div className={`learning-feedback ${passed ? 'passed' : 'incorrect'}`}>
      <strong>{passed ? 'Correct' : 'Review this answer'}</strong>
      <p>{question.explanation}</p>
    </div>
  )
}
