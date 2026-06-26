"# Library_Management_System"

create db by docker :
docker run --name library -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=123 -e POSTGRES_DB=library -p 5432:5432 -v postgres_data:/var/lib/postgresql/data -d postgres:16
