CREATE TABLE public.users (
	id int8 GENERATED ALWAYS AS IDENTITY NOT NULL,
	user_id uuid NOT NULL,
	created_at timestamp DEFAULT now() NOT NULL,
	updated_at timestamp DEFAULT now() NOT NULL,
	CONSTRAINT user_id_key UNIQUE (user_id),
	CONSTRAINT user_pk PRIMARY KEY (id)
);

CREATE TABLE public.roles (
	id int8 GENERATED ALWAYS AS IDENTITY NOT NULL,
	"name" varchar(256) NOT NULL,
	CONSTRAINT roles_pk PRIMARY KEY (id),
	CONSTRAINT roles_unique UNIQUE (name)
);

CREATE TABLE public.user_roles (
	id int8 GENERATED ALWAYS AS IDENTITY NOT NULL,
	user_id int8 NOT NULL,
	role_id int8 NOT NULL,
	CONSTRAINT user_roles_pk PRIMARY KEY (id),
	CONSTRAINT user_roles_unique UNIQUE (user_id, role_id),
	CONSTRAINT user_roles_roles_fk FOREIGN KEY (role_id) REFERENCES public.roles(id),
	CONSTRAINT user_roles_users_fk FOREIGN KEY (user_id) REFERENCES public.users(id)
);
