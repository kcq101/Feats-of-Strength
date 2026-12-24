"""The twelve fighters: original characters built on the show's types, not portraits of its actors."""
belly = lambda a: {'stomach/stomach-pregnant-incr': a}
ears = lambda a: {'ears/l-ear-scale-incr': a, 'ears/r-ear-scale-incr': a}
CREAM, KHAKI, NAVY, BROWN = (.60, .55, .42), (.30, .22, .12), (.025, .035, .075), (.075, .042, .022)
CAST = [
 # The Shrinking Man: short, stocky, bald, furious.
 dict(sex='male', age=.42, weight=.75, muscle=-.1, height=-.75, skin='fair', hair='dark', do='ring', glasses=(.025, .021, .75), stubble=.25, mods={**belly(.45), 'head/head-round': .5, 'nose/nose-volume-incr': .3}, fit=dict(style='shirt', tuck=True, pat='plaid', col=(.40, .32, .20), col2=(.16, .10, .06), col3=(.45, .10, .05), pants=(.17, .13, .085), belt=BROWN)),
 # The Entrance: very tall, hair straight up, vintage bowling shirt.
 dict(sex='male', age=.45, weight=-.55, muscle=0, height=.28, skin='fair', hair='dark', do='tower', recede=.02, stubble=.35, mods={'head/head-scale-vert-incr': .7, 'chin/chin-prominent-incr': .4, 'nose/nose-hump-incr': .4, 'nose/nose-scale-vert-incr': .4}, fit=dict(style='shirt', pat='panels', col=CREAM, col2=(.36, .075, .035), col3=(.03, .025, .02), collar=CREAM, lapel=CREAM, pants=(.085, .065, .055))),
 # The Dancer: big dark curls, burgundy blazer.
 dict(sex='female', age=.25, weight=-.25, muscle=0, skin='pale', hair='dark', do='curls', eyes='brown', mods={'mouth/mouth-scale-horiz-incr': .3}, fit=dict(style='blazer', col=(.20, .022, .040), inner=(.70, .66, .56), pants=(.025, .022, .025), button=(.70, .50, .20))),
 # The Founder of the holiday: old, loud, louder shirt.
 dict(sex='male', age=.95, weight=.45, muscle=-.2, height=-.35, skin='fair', hair='grey', do='ring', eyes='brown', browlen=.017, glasses=(.028, .022, .8), framecol=(.05, .025, .012), mods={**belly(.4), **ears(.5), 'nose/nose-volume-incr': .7}, fit=dict(style='shirt', pat='floral', scale=13, col=(.03, .20, .22), col2=(.62, .20, .05), col3=(.64, .55, .30), collar=(.03, .20, .22), lapel=(.03, .20, .22), pants=(.42, .38, .30))),
 # The Face Painter: tall, square, in team colours from the neck up.
 dict(sex='male', age=.3, weight=.25, muscle=.75, height=.2, skin='fair', hair='dark', do='short', paint=(.42, .012, .010), mods={'head/head-square': .7, 'chin/chin-width-incr': .7, 'chin/chin-cleft-incr': .6}, fit=dict(style='shirt', tuck=True, pat='hoops', col=(.34, .015, .015), col2=(.025, .024, .026), col3=(.6, .6, .6), collar=(.62, .61, .57), lapel=(.30, .015, .015), pants=(.055, .085, .16), belt=(.02, .017, .015))),
 # The Mother: set orange hair, floral housecoat, no indoor voice.
 dict(sex='female', age=.8, weight=.55, muscle=-.2, height=-.45, skin='fair', hair='orange', do='perm', eyes='brown', mods={'nose/nose-point-down': .3, 'head/head-round': .4}, fit=dict(style='shirt', pat='floral', scale=21, col=(.42, .16, .26), col2=(.62, .52, .50), col3=(.30, .05, .22), collar=(.62, .50, .52), lapel=(.62, .50, .52), pants=(.22, .11, .17))),
 # The Pirate: did not agree to wear the shirt.
 dict(sex='male', age=.35, weight=-.1, muscle=.1, skin='fair', hair='dark', do='short', stubble=.2, mods={'head/head-scale-vert-incr': .25, 'nose/nose-hump-incr': .35, 'chin/chin-prominent-incr': .35}, fit=dict(style='puffy', col=(.70, .69, .66), pants=(.055, .085, .17), belt=(.02, .017, .015))),
 # The Mailman: round, sweaty, never delivers in the rain.
 dict(sex='male', age=.35, weight=1, muscle=0, height=-.35, skin='fair', hair='brown', do='short', hat='cap', mods={**belly(.8), 'head/head-fat-incr': .8, 'head/head-round': .7}, fit=dict(style='shirt', tuck=True, col=(.23, .34, .50), collar=(.20, .30, .46), pants=NAVY, belt=(.02, .017, .015), strap=BROWN, badge=(.75, .72, .66))),
 # The Attorney: outraged, egregiously well dressed.
 dict(sex='male', age=.5, weight=.05, muscle=.1, skin='deep', race={'african': 1}, hair='black', do='short', beard='stache', eyes='dark', glasses=(.024, .017, .8), framecol=(.55, .38, .12), fit=dict(style='blazer', pat='pin', col=(.028, .034, .070), col2=(.55, .56, .62), lapel=(.026, .031, .064), inner=(.72, .71, .69), tie=(.40, .025, .020), pants=(.026, .031, .064))),
 # The Soup Man: next.
 dict(sex='male', age=.55, weight=.3, muscle=.2, skin='olive', hair='black', do='short', beard='walrus', eyes='dark', hat='toque', browlen=.014, mods={'nose/nose-hump-incr': .6, 'nose/nose-volume-incr': .4}, fit=dict(style='chef', col=(.72, .71, .69), pants=(.05, .05, .055))),
 # The Low Talker: what?
 dict(sex='female', age=.3, weight=-.35, muscle=-.2, skin='pale', hair='auburn', do='pony', eyes='green', fit=dict(style='blazer', col=(.42, .26, .045), inner=(.025, .024, .026), pants=(.06, .045, .035), button=(.03, .025, .02))),
 # The Library Cop: about that overdue book.
 dict(sex='female', age=.45, weight=.1, muscle=.3, height=.3, skin='deep', race={'african': 1}, hair='black', do='afro', eyes='dark', hat='fedora', fit=dict(style='blazer', double=True, sash=True, col=(.36, .27, .155), inner=(.68, .67, .64), tie=(.03, .028, .03), belt=(.30, .22, .12), pants=(.06, .055, .05), button=(.06, .035, .02))),
]
