import { useEffect, useMemo, useRef, useState } from 'react'
import {
    Timestamp,
    addDoc,
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from 'firebase/firestore'
import './App.css'
import { db, isFirebaseConfigured, missingFirebaseKeys } from './firebase'

const TODOS_COLLECTION = 'To-Do List'
const DEVICE_ID_STORAGE_KEY = 'todo-app-device-id'

const createDeviceId = () => {
    const timestampPart = Date.now().toString(36)
    const randomPart = Math.random().toString(36).slice(2)
    return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `device-${timestampPart}-${randomPart}`
}

const ensureDeviceId = () => {
    if (typeof window === 'undefined') {
        return null
    }

    const storedId = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY)
    if (storedId) {
        return storedId
    }

    const newId = createDeviceId()
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, newId)
    return newId
}

function App() {
    const [deviceId, setDeviceId] = useState(() => ensureDeviceId())
    const [isDeviceInitializing, setIsDeviceInitializing] = useState(
        typeof window === 'undefined'
            ? true
            : !window.localStorage.getItem(DEVICE_ID_STORAGE_KEY),
    )
    const [todos, setTodos] = useState([])
    const [inputValue, setInputValue] = useState('')
    const [dueDateValue, setDueDateValue] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [isTodosLoading, setIsTodosLoading] = useState(true)
    const [showCelebration, setShowCelebration] = useState(false)
    const celebrationTimeoutRef = useRef(null)

    useEffect(() => {
        if (typeof window === 'undefined') {
            return
        }

        const storedId = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY)
        if (storedId) {
            setDeviceId(storedId)
            setIsDeviceInitializing(false)
            return
        }

        const newId = createDeviceId()
        window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, newId)
        setDeviceId(newId)
        setIsDeviceInitializing(false)
    }, [])

    useEffect(() => {
        if (!isFirebaseConfigured || !db || !deviceId) {
            setTodos([])
            setIsTodosLoading(false)
            return undefined
        }

        setIsTodosLoading(true)

        const deviceTodosQuery = query(
            collection(db, TODOS_COLLECTION),
            where('uid', '==', deviceId),
            orderBy('createdAt', 'desc'),
        )

        const unsubscribe = onSnapshot(
            deviceTodosQuery,
            (snapshot) => {
                const nextTodos = snapshot.docs.map((todoDoc) => {
                    const data = todoDoc.data()
                    const createdAt =
                        data.createdAt?.toDate?.() ??
                        (data.createdAtClient ? new Date(data.createdAtClient) : null)
                    const dueDate =
                        data.dueDate?.toDate?.() ??
                        (data.dueDateClient ? new Date(data.dueDateClient) : null)
                    return {
                        id: todoDoc.id,
                        ...data,
                        createdAt,
                        dueDate,
                    }
                })
                setTodos(nextTodos)
                setIsTodosLoading(false)
            },
            (snapshotError) => {
                setErrorMessage(snapshotError.message)
                setIsTodosLoading(false)
            },
        )

        return unsubscribe
    }, [deviceId])

    const handleSubmit = async (event) => {
        event.preventDefault()
        const text = inputValue.trim()

        if (!isFirebaseConfigured || !db) {
            setErrorMessage(
                'Firebase is not configured. Update your environment variables to save tasks.',
            )
            return
        }

        if (!text || !deviceId) {
            return
        }

        try {
            setIsSubmitting(true)
            setErrorMessage('')
            const dueDateTimestamp = dueDateValue
                ? Timestamp.fromDate(new Date(`${dueDateValue}T00:00:00`))
                : null
            await addDoc(collection(db, TODOS_COLLECTION), {
                uid: deviceId,
                ownerName: null,
                ownerEmail: null,
                ownerPhotoURL: null,
                text,
                completed: false,
                createdAt: serverTimestamp(),
                createdAtClient: Date.now(),
                dueDate: dueDateTimestamp,
                dueDateClient: dueDateTimestamp ? `${dueDateValue}T00:00:00` : null,
            })
            setInputValue('')
            setDueDateValue('')
        } catch (submitError) {
            setErrorMessage(submitError.message)
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleToggle = async (todoId, completed) => {
        if (!isFirebaseConfigured || !db) {
            return
        }

        try {
            setErrorMessage('')
            await updateDoc(doc(db, TODOS_COLLECTION, todoId), {
                completed: !completed,
            })
        } catch (toggleError) {
            setErrorMessage(toggleError.message)
        }
    }

    const handleDelete = async (todoId) => {
        if (!isFirebaseConfigured || !db) {
            return
        }

        try {
            setErrorMessage('')
            await deleteDoc(doc(db, TODOS_COLLECTION, todoId))
        } catch (deleteError) {
            setErrorMessage(deleteError.message)
        }
    }

    const { activeCount, completedCount } = useMemo(() => {
        let active = 0
        let completed = 0

        todos.forEach((todo) => {
            if (todo.completed) {
                completed += 1
            } else {
                active += 1
            }
        })

        return { activeCount: active, completedCount: completed }
    }, [todos])

    const handleDismissCelebration = () => {
        if (celebrationTimeoutRef.current) {
            window.clearTimeout(celebrationTimeoutRef.current)
            celebrationTimeoutRef.current = null
        }
        setShowCelebration(false)
    }

    useEffect(() => {
        if (celebrationTimeoutRef.current) {
            window.clearTimeout(celebrationTimeoutRef.current)
            celebrationTimeoutRef.current = null
        }

        if (!deviceId) {
            setShowCelebration(false)
            return
        }

        if (activeCount === 0 && completedCount > 0) {
            setShowCelebration(true)
            celebrationTimeoutRef.current = window.setTimeout(() => {
                setShowCelebration(false)
                celebrationTimeoutRef.current = null
            }, 3600)
        } else {
            setShowCelebration(false)
        }

        return () => {
            if (celebrationTimeoutRef.current) {
                window.clearTimeout(celebrationTimeoutRef.current)
                celebrationTimeoutRef.current = null
            }
        }
    }, [deviceId, activeCount, completedCount])

    if (!isFirebaseConfigured) {
        return (
            <div className="app">
                <div className="card">
                    <h1>Connect Firebase</h1>
                    <p>
                        The site is missing Firebase credentials. Copy the values from your Firebase
                        console into a <code>.env</code> file using the keys listed in README.md and
                        restart the dev server.
                    </p>
                    {missingFirebaseKeys.length > 0 ? (
                        <p className="error">
                            Missing keys: {missingFirebaseKeys.join(', ')}. These fields are required.
                        </p>
                    ) : null}
                </div>
            </div>
        )
    }

    if (isDeviceInitializing) {
        return (
            <div className="app">
                <div className="card">
                    <h1>Preparing your workspace...</h1>
                </div>
            </div>
        )
    }

    return (
        <div className="app">
            <div className="shell">
                {showCelebration ? (
                    <div
                        className="celebration"
                        role="status"
                        aria-live="polite"
                        onClick={handleDismissCelebration}
                    >
                        <div className="celebration__content">
                            <span className="celebration__emoji" aria-hidden="true">
                                🎉
                            </span>
                            <p className="celebration__text">All tasks complete! You&apos;re amazing!</p>
                        </div>
                        <div className="celebration__confetti">
                            {Array.from({ length: 14 }).map((_, index) => (
                                <span key={index} className={`confetti confetti--${(index % 7) + 1}`} />
                            ))}
                        </div>
                    </div>
                ) : null}

                <header className="shell__header">
                    <div className="shell__heading">
                        <span className="shell__eyebrow">Welcome back ✨</span>
                        <h1 className="shell__title">Your Personalized To-Do List</h1>
                        <p className="shell__subtitle">
                            Capture little wins, celebrate progress, and keep everything saved on this device.
                        </p>
                    </div>
                </header>

                <section className="shell__summary" aria-label="Task summary">
                    <div className="summary-card">
                        <span className="summary-card__label">Active</span>
                        <span className="summary-card__value">{activeCount}</span>
                    </div>
                    <div className="summary-card">
                        <span className="summary-card__label">Completed</span>
                        <span className="summary-card__value">{completedCount}</span>
                    </div>
                    <div className="summary-card summary-card--highlight">
                        <span className="summary-card__label">All Tasks</span>
                        <span className="summary-card__value">{todos.length}</span>
                    </div>
                </section>

                <form className="todo-form" onSubmit={handleSubmit}>
                    <label className="todo-form__label" htmlFor="todo-input">
                        Add a task
                    </label>
                    <div className="todo-form__controls">
                        <input
                            autoComplete="off"
                            className="todo-form__input"
                            id="todo-input"
                            placeholder="e.g. Book flights for vacation"
                            value={inputValue}
                            onChange={(event) => setInputValue(event.target.value)}
                            disabled={isSubmitting}
                        />
                        <input
                            aria-label="Due date"
                            className="todo-form__input todo-form__input--date"
                            id="todo-due-date"
                            type="date"
                            value={dueDateValue}
                            onChange={(event) => setDueDateValue(event.target.value)}
                            disabled={isSubmitting}
                        />
                        <button
                            className="button"
                            disabled={isSubmitting || inputValue.trim().length === 0}
                            type="submit"
                        >
                            {isSubmitting ? 'Saving...' : 'Add task'}
                        </button>
                    </div>
                </form>

                {errorMessage ? <p className="error">{errorMessage}</p> : null}

                <section aria-live="polite" className="todo-list">
                    {isTodosLoading ? (
                        <div className="todo-list__loading">
                            <span className="spinner" aria-hidden="true" />
                            <span>Gathering your lovely tasks...</span>
                        </div>
                    ) : todos.length === 0 ? (
                        <p className="todo-list__empty">
                            You’re all caught up! Create your first task above.
                        </p>
                    ) : (
                        <ul>
                            {todos.map((todo) => (
                                <li
                                    className={`todo-item ${todo.completed ? 'todo-item--completed' : ''}`}
                                    key={todo.id}
                                >
                                    <label className="todo-item__label">
                                        <input
                                            checked={Boolean(todo.completed)}
                                            onChange={() => handleToggle(todo.id, todo.completed)}
                                            type="checkbox"
                                        />
                                        <span>{todo.text}</span>
                                    </label>
                                    <div className="todo-item__actions">
                                        {todo.dueDate ? (
                                            <span className="todo-item__due-date">
                                                Due{' '}
                                                {todo.dueDate.toLocaleDateString(undefined, {
                                                    month: 'short',
                                                    day: 'numeric',
                                                })}
                                            </span>
                                        ) : null}
                                        {todo.createdAt ? (
                                            <time
                                                className="todo-item__timestamp"
                                                dateTime={todo.createdAt.toISOString()}
                                            >
                                                {todo.createdAt.toLocaleString(undefined, {
                                                    month: 'short',
                                                    day: 'numeric',
                                                })}
                                            </time>
                                        ) : null}
                                        <button
                                            className="button button--icon"
                                            onClick={() => handleDelete(todo.id)}
                                            type="button"
                                            aria-label={`Delete ${todo.text}`}
                                        >
                                            ✕
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </div>
    )
}

export default App

