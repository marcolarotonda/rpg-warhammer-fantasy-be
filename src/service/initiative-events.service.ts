/** Tells the open initiative streams that the order changed. */
export function createInitiativeEventsService() {
    let listener: (() => void) | undefined;

    return {
        emitChange: (): void => {
            listener?.();
        },
        onChange: (fn: () => void): void => {
            listener = fn;
        },
    };
}

export type InitiativeEventsService = ReturnType<
    typeof createInitiativeEventsService
>;
