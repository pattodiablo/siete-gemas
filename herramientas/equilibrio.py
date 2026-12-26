"""Simula partidas para elegir cuántas cartas hay de cada tipo. Uso: python3 herramientas/equilibrio.py

Copia las reglas de src/juego.js: el mazo sigue de una ronda a otra, se rebaraja al quedar menos de 8 cartas
o al subir de nivel, y el jugador ataca cuando el riesgo de la próxima carta pasa de su umbral.
Cada columna muestra: umbral, nivel medio alcanzado, segundos por partida y % de almas perdidas por la Calavera.
"""
import random
from concurrent.futures import ProcessPoolExecutor

H0, HS, HEAL = 120, 60, .25   # vida del nivel 1, vida extra por nivel, parte que se cura


def baraja(ecl, x2, cal, tri):
    d = [n for n in range(1, 14) for _ in range(4)] + ['mas'] * 4 + ['vida'] * 3 + ['eclipse'] * ecl + ['x2'] * x2 + ['calavera'] * cal + ['tributo'] * tri
    random.shuffle(d)
    return d


def partida(th, ecl, x2, cal=1, tri=3, sube=.15, salva=True, acumula=True, premio=0, reserva=2, usa=.2):
    lv, al, t, porcal, perd = 1, 3, 0, 0, 0
    venc, regalo = random.randrange(5), 0  # las victorias para el chasquido final se acumulan entre partidas
    M = hp = H0
    guard = 0  # corazones guardados: se quedan entre rondas y se usan cuando el riesgo pasa de `usa`
    d = baraja(ecl, x2, cal, tri)
    while al and lv < 30 and t < 3000:
        h, ex, v, dob = [], 0, regalo, 0; regalo = 0
        while True:
            if len(d) < 8:
                d = baraja(ecl, x2, cal, tri)
            mult = 2 ** (dob if acumula else min(1, dob))
            poder = (sum(h) + ex) * max(1, len(h)) * mult
            r = sum(c in h or c == 'calavera' for c in d) / len(d)
            if h and poder >= hp:
                break
            if guard and not v and r > min(th, usa):
                guard -= 1; v = 1
            if h and not v and r > th:
                break
            c = d.pop()
            t += 3
            if c == 'mas': ex += 3
            elif c == 'vida':
                if guard < reserva: guard += 1
                else: v += 1
            elif c == 'x2': dob += 1
            elif c == 'tributo':
                hp += round(sube * M); M = max(M, hp)  # puede pasar del máximo
            elif c == 'eclipse':
                break  # ataca a la fuerza con el poder que haya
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
            lv += 1; M = hp = H0 + HS * (lv - 1); al = min(3, al + 1); d = baraja(ecl, x2, cal, tri); venc += 1
            if venc % 5 == 0 and random.random() < premio:
                al, regalo = 3, 1  # destruyó el planeta: almas llenas y un corazón
        elif poder:
            hp = min(M, hp + HEAL * M)
    return lv, t, porcal, perd


def tabla(ecl, x2, n=600, **k):
    out = []
    for th in (.08, .14, .2, .26, .32, .4, 1):
        lv, t, f, p = (sum(x) for x in zip(*[partida(th, ecl, x2, **k) for _ in range(n)]))
        out.append(f'{th:.2f}: {lv/n:4.1f} {t/n:5.0f}s {100*f/max(1,p):3.0f}%')
    return (f'eclipse={ecl} x2={x2} {k or ""}\n   ' + ' | '.join(out))


def caso(k):
    return tabla(**k)


if __name__ == '__main__':
    base = dict(ecl=3, x2=3)
    casos = [dict(base, tri=0)]
    casos += [dict(base, tri=t, sube=v) for t, v in ((2, .15), (3, .1), (3, .15), (3, .2), (4, .15))]
    casos += [dict(base, x2=4), dict(base, ecl=2), dict(base, salva=False), dict(base, acumula=False), dict(base, premio=.8)]
    casos += [dict(base, premio=.8, reserva=n) for n in (0, 1, 2, 3, 9)]
    with ProcessPoolExecutor(4) as grupo:  # varios casos a la vez, sin ocupar toda la computadora
        for linea in grupo.map(caso, casos):
            print(linea)
