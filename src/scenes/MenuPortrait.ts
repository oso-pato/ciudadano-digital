export interface MenuPortraitLayout {
  portrait: boolean;
  titleX: number;
  titleY: number;
  titleSize: number;
  subtitleY: number;
  rankingX: number;
  rankingY: number;
  rankingW: number;
  rankingH: number;
  rankingFont: number;
  panelX: number;
  panelY: number;
  panelW: number;
  panelH: number;
  listX: number;
  cardX: number;
  cardW: number;
  cardH: number;
  cardStep: number;
  cardStartY: number;
  cardFont: number;
  helpY: number;
  helpFont: number;
  difficultyY: number;
}

export function menuPortraitLayout(portrait: boolean, extras: boolean): MenuPortraitLayout {
  if (!portrait) {
    return {
      portrait: false,
      titleX: 210,
      titleY: 80,
      titleSize: 46,
      subtitleY: 186,
      rankingX: 210,
      rankingY: 250,
      rankingW: 188,
      rankingH: 40,
      rankingFont: 16,
      panelX: 432,
      panelY: 21,
      panelW: 502,
      panelH: 498,
      listX: 464,
      cardX: 683,
      cardW: 450,
      cardH: extras ? 36 : 46,
      cardStep: extras ? 40 : 50,
      cardStartY: extras ? 104 : 114,
      cardFont: 17,
      helpY: 448,
      helpFont: 14,
      difficultyY: 418
    };
  }
  return {
    portrait: true,
    titleX: 480,
    titleY: 22,
    titleSize: 26,
    subtitleY: 70,
    rankingX: 480,
    rankingY: 98,
    rankingW: 220,
    rankingH: 36,
    rankingFont: 16,
    panelX: 24,
    panelY: 124,
    panelW: 912,
    panelH: 404,
    listX: 52,
    cardX: 480,
    cardW: 868,
    cardH: extras ? 36 : 40,
    cardStep: extras ? 38 : 42,
    cardStartY: extras ? 196 : 200,
    cardFont: 18,
    helpY: 492,
    helpFont: 14,
    difficultyY: 456
  };
}
