import React, { useRef, useState } from 'react';
import { AlertTriangle, Award, BookOpen, Send, Sparkles } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import type { AcademicAssistantSummary } from '../../types';

type Message = {
  id: number;
  role: 'student' | 'assistant';
  content: string;
};

const starterMessages: Message[] = [{
  id: 0,
  role: 'assistant',
  content: 'Ask me about your attendance, published marks, or academic progress. I can only use your own records.',
}];

const suggestedQuestions = [
  'How is my attendance?',
  'Which subjects should I focus on?',
  'Summarize my published marks.',
];

export const AcademicAssistantPage = () => {
  const { error } = useToast();
  const [messages, setMessages] = useState(starterMessages);
  const [summary, setSummary] = useState<AcademicAssistantSummary | null>(null);
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const nextMessageId = useRef(1);

  const sendQuestion = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isLoading) return;

    setMessages(current => [...current, {
      id: nextMessageId.current++,
      role: 'student',
      content: trimmedQuestion,
    }]);
    setQuestion('');
    setIsLoading(true);

    try {
      const response = await campusApi.askAcademicAssistant(trimmedQuestion);
      if (!response.success || !response.data) {
        throw new Error(response.message || 'Could not load your academic information');
      }

      const assistantResponse = response.data;
      setSummary(assistantResponse.summary);
      setMessages(current => [...current, {
        id: nextMessageId.current++,
        role: 'assistant',
        content: assistantResponse.aiAvailable && assistantResponse.answer
          ? assistantResponse.answer
          : 'AI suggestions are unavailable right now. Your calculated attendance and published-mark summary is shown below.',
      }]);
    } catch (requestError) {
      const message = requestError instanceof Error
        ? requestError.message
        : 'Could not reach the academic assistant';
      error('Assistant unavailable', message);
      setMessages(current => [...current, {
        id: nextMessageId.current++,
        role: 'assistant',
        content: `I could not load your academic records right now. ${message}`,
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header>
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-primary-100 p-3 text-primary-700">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Academic Assistant</h1>
            <p className="mt-1 text-slate-500">Personal feedback based on your attendance and published marks.</p>
          </div>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary-600" />
            Ask about your progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="mb-5 flex max-h-96 min-h-56 flex-col gap-3 overflow-y-auto rounded-lg bg-slate-50 p-4"
            aria-live="polite"
          >
            {messages.map(message => (
              <div
                key={message.id}
                className={`max-w-[85%] whitespace-pre-wrap rounded-xl px-4 py-3 text-sm ${
                  message.role === 'student'
                    ? 'self-end bg-primary-600 text-white'
                    : 'self-start border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {message.content}
              </div>
            ))}
            {isLoading && (
              <div className="self-start rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
                Checking your academic records…
              </div>
            )}
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            {suggestedQuestions.map(suggestion => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setQuestion(suggestion)}
                disabled={isLoading}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 hover:border-primary-300 hover:text-primary-700 disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <form onSubmit={sendQuestion} className="flex items-end gap-3">
            <label className="sr-only" htmlFor="academic-assistant-question">Your question</label>
            <textarea
              id="academic-assistant-question"
              value={question}
              onChange={event => setQuestion(event.target.value.slice(0, 500))}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              maxLength={500}
              rows={2}
              placeholder="Ask about your attendance or published marks…"
              disabled={isLoading}
              className="min-h-12 flex-1 resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100 disabled:bg-slate-100"
            />
            <Button type="submit" disabled={isLoading || !question.trim()}>
              <Send className="mr-2 h-4 w-4" />
              Ask
            </Button>
          </form>
          <p className="mt-2 text-right text-xs text-slate-400">{question.length}/500</p>
        </CardContent>
      </Card>

      {summary && (
        <section aria-label="Calculated academic summary" className="space-y-4">
          {!summary.totalAttendanceSessions && !summary.publishedAssessmentCount && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              No attendance or published marks are recorded for your account yet.
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <BookOpen className="h-5 w-5 text-primary-600" />
                <div>
                  <p className="text-xs text-slate-500">Attendance</p>
                  <p className="font-semibold text-slate-900">
                    {summary.totalAttendanceSessions ? `${summary.attendancePercentage}%` : 'No records'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {summary.attendedSessions}/{summary.totalAttendanceSessions} sessions attended
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <Award className="h-5 w-5 text-primary-600" />
                <div>
                  <p className="text-xs text-slate-500">Published marks average</p>
                  <p className="font-semibold text-slate-900">
                    {summary.publishedAssessmentCount ? `${summary.averageMarksPercentage}%` : 'No records'}
                  </p>
                  <p className="text-xs text-slate-500">{summary.publishedAssessmentCount} assessments</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-3 p-4">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                <div>
                  <p className="text-xs text-slate-500">Subjects to focus on</p>
                  <p className="font-semibold text-slate-900">
                    {summary.lowMarkSubjects.length ? summary.lowMarkSubjects.join(', ') : 'None identified'}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Subject breakdown</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div>
                <h2 className="mb-2 text-sm font-semibold text-slate-700">Attendance by subject</h2>
                {summary.attendanceBySubject.length ? (
                  <div className="space-y-2">
                    {summary.attendanceBySubject.map(subject => (
                      <div key={subject.subjectName} className="flex items-center justify-between gap-4 text-sm">
                        <span className="text-slate-700">{subject.subjectName}</span>
                        <span className={subject.percentage < 75 ? 'font-medium text-amber-700' : 'text-slate-600'}>
                          {subject.percentage}% ({subject.attendedSessions}/{subject.totalSessions})
                        </span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-slate-500">No attendance records yet.</p>}
              </div>
              <div>
                <h2 className="mb-2 text-sm font-semibold text-slate-700">Published marks by subject</h2>
                {summary.subjectPerformance.length ? (
                  <div className="space-y-3">
                    {summary.subjectPerformance.map(subject => (
                      <div key={subject.subjectName} className="rounded-lg border border-slate-200 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-medium text-slate-800">{subject.subjectName}</span>
                          <span className={subject.averagePercentage < 60 ? 'font-semibold text-amber-700' : 'text-slate-600'}>
                            Average {subject.averagePercentage}%
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {subject.assessments.map(assessment =>
                            `${assessment.examType}: ${assessment.obtainedMarks}/${assessment.maximumMarks} (${assessment.percentage}%, ${assessment.grade})`
                          ).join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-slate-500">No published marks yet.</p>}
              </div>
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
};
