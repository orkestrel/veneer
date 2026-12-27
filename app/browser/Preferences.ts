import type { PreferenceRecord, PreferenceWrite } from './types.js'
import { PREFERENCES_DATABASE, PREFERENCES_ID, PREFERENCES_STORE } from './constants.js'
import { PreferenceError } from './errors.js'
import { parsePreferenceRecord } from './validators.js'

/** Owns the connection and atomic revision checks for preferences on this device. */
export class Preferences {
	#name: string
	#connection: IDBDatabase | undefined
	#database: Promise<IDBDatabase> | undefined
	#transactions = new Set<IDBTransaction>()
	#destroyed = false

	constructor(database = PREFERENCES_DATABASE) {
		this.#name = database
	}

	/** Reports whether this owner has released its connection. */
	get destroyed(): boolean {
		return this.#destroyed
	}

	/** Reads and validates the saved snapshot; malformed data remains untouched. */
	read(): Promise<PreferenceRecord | undefined> {
		return this.#run('readonly')
	}

	/** Checks the expected revision and writes in one transaction, resolving after commit. */
	async save(input: PreferenceWrite, signal?: AbortSignal): Promise<PreferenceRecord> {
		const record = parsePreferenceRecord({
			...input,
			version: 1,
			revision: (input.revision ?? 0) + 1,
		})
		if (record === undefined) throw new PreferenceError('Preferences: invalid', { code: 'invalid' })
		const saved = await this.#run(
			'readwrite',
			{ id: record.id, revision: input.revision, values: record.values },
			false,
			signal,
		)
		if (saved === undefined) throw new PreferenceError('Preferences: storage', { code: 'storage' })
		return saved
	}

	/** Removes only a malformed record after explicit recovery; a valid replacement is protected. */
	async recover(): Promise<void> {
		await this.#run('readwrite', undefined, true)
	}

	/** Aborts owned work and releases the database. Safe to repeat. */
	destroy(): void {
		if (this.#destroyed) return
		this.#destroyed = true
		for (const transaction of this.#transactions) {
			try {
				transaction.abort()
			} catch {
				/* The transaction has already completed. */
			}
		}
		this.#connection?.close()
		this.#connection = undefined
	}

	async #open(): Promise<IDBDatabase> {
		if (this.#destroyed) throw new PreferenceError('Preferences: destroyed', { code: 'destroyed' })
		if (this.#connection !== undefined) return this.#connection
		if (this.#database !== undefined) return this.#database
		this.#database = new Promise<IDBDatabase>((resolve, reject) => {
			const request = indexedDB.open(this.#name, 1)
			const refusal = new AbortController()
			request.addEventListener('upgradeneeded', () => {
				request.result.createObjectStore(PREFERENCES_STORE, { keyPath: 'id' })
			})
			request.addEventListener('blocked', () => {
				refusal.abort()
				reject(
					new PreferenceError('Preferences: storage', {
						code: 'storage',
						cause: new DOMException('Database upgrade blocked', 'InvalidStateError'),
					}),
				)
			})
			request.addEventListener('error', () =>
				reject(
					new PreferenceError('Preferences: storage', { code: 'storage', cause: request.error }),
				),
			)
			request.addEventListener('success', () => {
				const connection = request.result
				if (refusal.signal.aborted || this.#destroyed) {
					connection.close()
					const code = this.#destroyed ? 'destroyed' : 'storage'
					reject(new PreferenceError(`Preferences: ${code}`, { code }))
					return
				}
				this.#connection = connection
				connection.addEventListener('versionchange', () => {
					connection.close()
					if (this.#connection === connection) this.#connection = undefined
				})
				resolve(connection)
			})
		})
		try {
			return await this.#database
		} finally {
			this.#database = undefined
		}
	}

	async #run(
		mode: IDBTransactionMode,
		input?: PreferenceWrite,
		recovery = false,
		signal?: AbortSignal,
	): Promise<PreferenceRecord | undefined> {
		const connection = await this.#open()
		if (this.#destroyed) throw new PreferenceError('Preferences: destroyed', { code: 'destroyed' })
		if (signal?.aborted === true)
			throw new PreferenceError('Preferences: canceled', { code: 'canceled' })
		return new Promise((resolve, reject) => {
			const transaction = connection.transaction(PREFERENCES_STORE, mode)
			const lifetime = new AbortController()
			const cancellation = new AbortController()
			const fault = new AbortController()
			const written =
				input === undefined
					? undefined
					: parsePreferenceRecord({ ...input, version: 1, revision: (input.revision ?? 0) + 1 })
			this.#transactions.add(transaction)
			signal?.addEventListener(
				'abort',
				() => {
					cancellation.abort()
					try {
						transaction.abort()
					} catch {
						/* Commit already won; completion remains authoritative. */
					}
				},
				{ signal: lifetime.signal },
			)
			transaction.addEventListener('complete', () => {
				lifetime.abort()
				this.#transactions.delete(transaction)
				const raw: unknown = request.result
				if (recovery) resolve(undefined)
				else resolve(input === undefined ? parsePreferenceRecord(raw) : written)
			})
			transaction.addEventListener('abort', () => {
				lifetime.abort()
				this.#transactions.delete(transaction)
				const reason: unknown = fault.signal.reason
				const code = this.#destroyed ? 'destroyed' : 'storage'
				reject(
					cancellation.signal.aborted
						? new PreferenceError('Preferences: canceled', { code: 'canceled' })
						: (reason ??
								new PreferenceError(`Preferences: ${code}`, { code, cause: transaction.error })),
				)
			})
			const store = transaction.objectStore(PREFERENCES_STORE)
			const request = store.get(PREFERENCES_ID)
			request.addEventListener('success', () => {
				try {
					const raw: unknown = request.result
					const current = raw === undefined ? undefined : parsePreferenceRecord(raw)
					if (recovery) {
						if (current !== undefined)
							throw new PreferenceError('Preferences: conflict', { code: 'conflict' })
						store.delete(PREFERENCES_ID)
						return
					}
					if (raw !== undefined && current === undefined)
						throw new PreferenceError('Preferences: invalid', { code: 'invalid' })
					if (input === undefined) return
					if (current?.revision !== input.revision)
						throw new PreferenceError('Preferences: conflict', { code: 'conflict' })
					if (written === undefined)
						throw new PreferenceError('Preferences: invalid', { code: 'invalid' })
					store.put(written)
				} catch (error) {
					fault.abort(error)
					transaction.abort()
				}
			})
		})
	}
}
