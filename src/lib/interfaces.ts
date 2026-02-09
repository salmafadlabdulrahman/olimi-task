export type Langauges = {
  id: string;
  name: string;
  code: string;
};

export type Voices = {
  id: string;
  echo: string;
  name: string;
  tag: string;
  language: string;
};

export type Prompts = {
  id: string;
  name: string;
  description: string;
};

export type Models = {
  id: string;
  name: string;
  description: string;
};
