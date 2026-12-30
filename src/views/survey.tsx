'use client';

import styles from '@/styles/survey.module.css';
import ControlButtons from '@/components/ControlButtons';
import Confetti from 'react-confetti';
import SEO from '@/components/SEO';
import { clx } from '@/helpers';
import useWindowResize from '@/hooks/useWindowResize';
import useSurvey, { type Question } from '@/hooks/useSurvey';
import NavigationArrows from '@/components/NavigationArrows';
import QuestionBlock from '@/components/QuestionBlock';
import WindowContent from '@/components/Window/Content';
import usePrefersReducedMotion from '@/hooks/usePrefersReducedMotion';
import { useWindow } from '@/context/windows';
import surveyCopy from '../intl/survey';
import { useLocale } from '@/navigation';

const Survey = () => {
    const { width, height } = useWindowResize();
    const isInSheet = !useWindow()?.minimise;
    const copy = surveyCopy(useLocale());
    const {
        questions,
        answers,
        surveySuccess,
        totalQuestions,
        currentQuestionNum,
        questionsDoneNum,
        handleNextQuestion,
        handlePreviousQuestion,
        handleAnswerOptionClick,
    } = useSurvey();
    const prefersReducedMotion = usePrefersReducedMotion();

    return (
        <>
            {/*
             * SDD-L06: a full-viewport 100-piece burst with no opt-out. Large-area unexpected motion
             * is the canonical vestibular trigger, and the global prefers-reduced-motion block cannot
             * help here — this is a canvas painting on a timer, not a CSS animation. So it is gated in
             * JS, and the canvas is hidden from assistive tech either way.
             */}
            <Confetti
                width={width}
                height={height}
                numberOfPieces={100}
                run={surveySuccess && !prefersReducedMotion}
                aria-hidden="true"
            />
            <SEO
                noimage={false}
                /* SDD-L08: title and description were Spanish literals on a trilingual site,
                   hardcoded here rather than in any catalogue. */
                meta={{
                    title: copy.seo.title,
                    description: copy.seo.description,
                    noindex: true,
                }}
            />
            <WindowContent
                withPadding
                header={
                    <div className={styles.header}>
                        {/* A sheet has its own bar. */}
                        {isInSheet ? <span /> : <ControlButtons />}
                        <span>
                            {currentQuestionNum > 0 && currentQuestionNum < 11 && (
                                <span>
                                    {currentQuestionNum} / {totalQuestions - 2}
                                </span>
                            )}
                        </span>
                    </div>
                }
                body={
                    <div className={clx(styles.container, isInSheet ? styles.inSheet : '')}>
                        {questions.map((question: Question, index: number) => (
                            <QuestionBlock
                                key={index}
                                question={question}
                                index={index}
                                currentQuestionNum={currentQuestionNum}
                                answers={answers}
                                handleAnswerOptionClick={handleAnswerOptionClick}
                            />
                        ))}
                    </div>
                }
                footer={
                    <div className={styles.buttons}>
                        <NavigationArrows
                            hidden={currentQuestionNum < 1 || currentQuestionNum > 10}
                            disabledLeft={currentQuestionNum < 2}
                            disabledRight={questionsDoneNum < currentQuestionNum}
                            onClickLeft={handlePreviousQuestion}
                            onClickRight={handleNextQuestion}
                        />
                    </div>
                }
            />
        </>
    );
};

export default Survey;
