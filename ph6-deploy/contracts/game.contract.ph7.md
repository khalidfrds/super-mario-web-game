# GAME CONTRACT — PH7: BONUSES

Extends the earlier contracts. Replaces the PH6 rule that allowed no power-ups beyond the mushroom.

## Power-ups (from `?`-blocks)
- **Mushroom**: small → big.
- **Fire flower**: gives fire power (and big size) from any state. Fire: `X` / `F`, or the fire button on touch. At most 2 fireballs at once.
- **Star**: 8 seconds; enemies cannot hurt the player and are defeated on contact. Pits and the timer still kill.

## Damage
- fire → big → small → life lost.
- Power is kept between levels and lost with a life.

## Extra lives
- Every 50 coins give one life, up to 5. At 5 lives the reward is 500 points instead.

## Enemies
- A fireball or star defeats an enemy for 100 points. Each enemy still scores once per level.

## Respawn
- Power-up blocks refill; coin blocks do not.
