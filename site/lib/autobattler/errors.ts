/** A rejected game rule guarantees that the operation did not commit. */
export class GameRuleError extends Error{
 constructor(message:string){super(message);this.name='GameRuleError';}
}
