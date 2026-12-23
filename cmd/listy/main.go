package main

import (
	"flag"
	"log"
	"net/http"
	"time"

	"listy/internal/server"
)

func main() {
	addr := flag.String("addr", ":8080", "HTTP listen address")
	assets := flag.String("assets", "client/dist", "built frontend directory")
	flag.Parse()

	srv := &http.Server{
		Addr:              *addr,
		Handler:           server.New(*assets),
		ReadHeaderTimeout: 5 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Printf("Listy listening on %s", *addr)
	log.Fatal(srv.ListenAndServe())
}
