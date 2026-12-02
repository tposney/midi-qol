/*
 * The user whose client does a creature's work when something happens to it or its items and effects are triggered:
 * an active player with it as their character, else an active player who owns it, else the active GM. Every client
 * works out the same answer, so each can tell whether the work is its own.
 */
export function responsibleUser(actor: Actor.Implementation | null | undefined): User.Implementation | null | undefined {
  if (actor) {
    const players = game.users?.players.filter(user => user.active) ?? [];
    const player = players.find(user => user.character === actor) ?? players.find(user => actor.testUserPermission(user, "OWNER"));
    if (player) return player;
  }
  return game.users?.activeGM;
}

export const responsibleHere = (actor: Actor.Implementation | null | undefined): boolean => !!responsibleUser(actor)?.isSelf;
