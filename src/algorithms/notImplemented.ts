/** Thrown by algorithm stubs that are not implemented yet. */
export class NotImplemented extends Error {
    /** The stub's arguments; passing them keeps unused-parameter checks quiet. */
    readonly inputs: readonly unknown[];

    constructor(what: string, ...inputs: unknown[]) {
        super(`${what} is not implemented yet`);
        this.name = "NotImplemented";
        this.inputs = inputs;
    }
}
