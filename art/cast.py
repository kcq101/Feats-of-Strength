"""The twelve fighters."""
WHITE, BLACK, BLUE, RED = (.62, .61, .57), (.030, .030, .034), (.045, .085, .22), (.30, .025, .022)
belly = lambda a: {'stomach/stomach-pregnant-incr': a}
CAST = [
 dict(sex='male', age=.55, weight=.45, muscle=0, skin='fair', hair='brown', do='ring', beard='stache', glasses=(.027, .020, .6), stubble=.35, mods={**belly(.25), 'nose/nose-scale-horiz-incr': .5}),
 dict(sex='male', age=.25, weight=-.3, muscle=.1, skin='pale', hair='brown', do='swept', stubble=.5, browlen=.012, mods={'head/head-scale-vert-incr': .5, 'chin/chin-prominent-incr': .5, 'nose/nose-hump-incr': .6}),
 dict(sex='female', age=.2, weight=-.1, muscle=.2, skin='pale', hair='chestnut', do='big', eyes='blue', gi=BLACK, belt=(.35, .02, .02)),
 dict(sex='male', age=.85, weight=.5, muscle=-.2, skin='pale', hair='grey', do='ring', beard=None, eyes='blue', browlen=.018, belt=(.45, .28, .06), glasses=(.024, .017, .9), mods={**belly(.35), 'nose/nose-volume-incr': .7, 'ears/l-ear-scale-incr': .5, 'ears/r-ear-scale-incr': .5}),
 dict(sex='male', age=.3, weight=1, muscle=.4, skin='brown', hair='black', do='bald', beard='full', eyes='dark', gi=BLUE, mods={**belly(.55), 'head/head-fat-incr': .5}),
 dict(sex='female', age=.75, weight=.3, muscle=-.2, skin='fair', hair='white', do='perm', brows='grey', eyes='blue', glasses=(.027, .021, .75), framecol=(.28, .02, .03), mods={'nose/nose-point-down': .4}),
 dict(sex='male', age=.3, weight=.2, muscle=.6, skin='tan', hair='black', do='short', beard='walrus', eyes='dark', gi=RED, mods={'chin/chin-width-incr': .6, 'head/head-square': .5}),
 dict(sex='male', age=.45, weight=-.6, muscle=-.4, skin='pale', hair='red', do='flat', eyes='green', glasses=(.026, .018, .5), belt=(.62, .61, .57), mods={'ears/l-ear-scale-incr': .8, 'ears/r-ear-scale-incr': .8, 'nose/nose-scale-depth-incr': .6}),
 dict(sex='female', age=.35, weight=.1, muscle=.3, skin='deep', hair='black', do='afro', eyes='dark', mods={'mouth/mouth-scale-horiz-incr': .4}),
 dict(sex='male', age=.6, weight=.8, muscle=.1, skin='olive', hair='grey', do='short', recede=.12, beard='goatee', eyes='brown', gi=BLACK, mods={**belly(.6), 'head/head-round': .6}),
 dict(sex='female', age=.3, weight=-.2, muscle=0, skin='olive', race={'asian': 1}, hair='black', do='bun', eyes='dark', gi=BLUE),
 dict(sex='male', age=.7, weight=0, muscle=.3, skin='deep', hair='white', do='short', beard='full', eyes='dark', belt=(.35, .02, .02), mods={'nose/nose-width1-incr': .4}),
]
