"""Simula partidas para elegir cuántas cartas hay de cada tipo. Uso: python3 herramientas/equilibrio.py

Copia las reglas de src/juego.js: el mazo sigue de una ronda a otra, se rebaraja al quedar menos de 8 cartas
o al subir de nivel, y el jugador guarda cuando el riesgo de la próxima carta pasa de su umbral.
Cada columna muestra: umbral, nivel medio alcanzado, segundos por partida y % de almas perdidas por la Calavera.
"""
import random

H0, HS, HEAL = 120, 60, .25   # vida del nivel 1, vida extra por nivel, parte que se cura


def baraja(ecl, x2, cal):
    d = [n for n in range(1, 14) for _ in range(4)] + ['mas'] * 4 + ['vida'] * 3 + ['eclipse'] * ecl + ['x2'] * x2 + ['calavera'] * cal
    random.shuffle(d)
    return d


def partida(th, ecl, x2, cal=1, salva=True, acumula=True):
    lv, al, t, porcal, perd = 1, 3, 0, 0, 0
    M = hp = H0
    d = baraja(ecl, x2, cal)
    while al and lv < 30 and t < 3000:
        h, ex, v, dob = [], 0, 0, 0
        while True:
            if len(d) < 8:
                d = baraja(ecl, x2, cal)
            mult = 2 ** (dob if acumula else min(1, dob))
            poder = (sum(h) + ex) * max(1, len(h)) * mult
            r = sum(c in h or c == 'calavera' for c in d) / len(d)
            if h and (poder >= hp or (not v and r > th)):
                break
            c = d.pop()
            t += 3
            if c == 'mas': ex += 3
            elif c == 'vida': v += 1
            elif c == 'x2': dob += 1
            elif c == 'eclipse':
                break  # guarda a la fuerza con el poder que haya
            elif c == 'calavera' or c in h:
                if v and (salva or c != 'calavera'):
                    v -= 1
                else:
                    al -= 1; perd += 1; porcal += c == 'calavera'; poder = 0
                    break
            else:
                h.append(c)
                if len(h) == 7:
                    poder = (sum(h) + ex) * 7 * mult * 2
                    break
        hp -= poder
        t += 4
        if hp <= 0:
            lv += 1; M = hp = H0 + HS * (lv - 1); al = min(3, al + 1); d = baraja(ecl, x2, cal)
        elif poder:
            hp = min(M, hp + HEAL * M)
    return lv, t, porcal, perd


def tabla(ecl, x2, n=600, **k):
    out = []
    for th in (.08, .14, .2, .26, .32, .4, 1):
        lv, t, f, p = (sum(x) for x in zip(*[partida(th, ecl, x2, **k) for _ in range(n)]))
        out.append(f'{th:.2f}: {lv/n:4.1f} {t/n:5.0f}s {100*f/max(1,p):3.0f}%')
    print(f'eclipse={ecl} x2={x2} {k or ""}\n   ' + ' | '.join(out))


if __name__ == '__main__':
    tabla(0, 0, cal=0)
    for ecl, x2 in ((2, 3), (2, 4), (3, 2), (3, 3), (3, 4), (4, 4)):
        tabla(ecl, x2)
    tabla(3, 4, salva=False)
    tabla(3, 4, acumula=False)
